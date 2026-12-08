import 'dotenv/config';
import express, { Request, Response, NextFunction } from 'express';
import crypto from 'node:crypto';
import fs from 'node:fs';
import path from 'node:path';
import multer from 'multer';
import { initializeApp, getApps, getApp } from 'firebase-admin/app';
import { getAuth } from 'firebase-admin/auth';
import { createServer as createViteServer } from 'vite';

const PORT = Number(process.env.PORT || 3000);
const ROOT_DIR = process.cwd();
const DATA_DIR = path.resolve(ROOT_DIR, 'data');
const UPLOADS_DIR = path.resolve(ROOT_DIR, 'private_uploads');
const ADMIN_AUTH_FILE = path.resolve(DATA_DIR, 'admin-auth.json');
const GUEST_BOOKINGS_FILE = path.resolve(DATA_DIR, 'guest-bookings.json');
const GUEST_CONTACTS_FILE = path.resolve(DATA_DIR, 'guest-contacts.json');

fs.mkdirSync(DATA_DIR, { recursive: true });
fs.mkdirSync(UPLOADS_DIR, { recursive: true });

// Load Firebase projectId (needs no IAM for verifyIdToken)
let firebaseProjectId = '';
try {
  const cfgRaw = fs.readFileSync(path.resolve(ROOT_DIR, 'firebase-applet-config.json'), 'utf8');
  const cfg = JSON.parse(cfgRaw);
  firebaseProjectId = typeof cfg.projectId === 'string' ? cfg.projectId : '';
} catch {
  firebaseProjectId = '';
}

const adminFirebaseApp = firebaseProjectId
  ? getApps().length
    ? getApp()
    : initializeApp({ projectId: firebaseProjectId })
  : null;
const firebaseAdminAuth = adminFirebaseApp ? getAuth(adminFirebaseApp) : null;

// Ephemeral fallback signing key in memory if ADMIN_SESSION_SECRET is unset
const SESSION_SECRET =
  process.env.ADMIN_SESSION_SECRET && process.env.ADMIN_SESSION_SECRET.length >= 16
    ? process.env.ADMIN_SESSION_SECRET
    : crypto.randomBytes(32).toString('hex');

const STREAM_SECRET = crypto.createHmac('sha256', SESSION_SECRET).update('media-stream-key').digest('hex');

// --- Helper Utilities ---
function safeEqualStr(a: string, b: string): boolean {
  const bufA = Buffer.from(a, 'utf8');
  const bufB = Buffer.from(b, 'utf8');
  if (bufA.length !== bufB.length) return false;
  return crypto.timingSafeEqual(bufA, bufB);
}

function hashPassword(password: string, saltHex?: string): { salt: string; hash: string } {
  const salt = saltHex || crypto.randomBytes(16).toString('hex');
  const derived = crypto.scryptSync(password, salt, 64).toString('hex');
  return { salt, hash: derived };
}

function signToken(payload: Record<string, unknown>, secret: string, ttlSeconds: number): string {
  const exp = Math.floor(Date.now() / 1000) + ttlSeconds;
  const body = Buffer.from(JSON.stringify({ ...payload, exp })).toString('base64url');
  const sig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  return `${body}.${sig}`;
}

function verifyToken<T extends { exp: number }>(token: string, secret: string): T | null {
  if (!token || typeof token !== 'string') return null;
  const parts = token.split('.');
  if (parts.length !== 2) return null;
  const [body, sig] = parts;
  const expectedSig = crypto.createHmac('sha256', secret).update(body).digest('base64url');
  if (!safeEqualStr(sig, expectedSig)) return null;
  try {
    const decoded = JSON.parse(Buffer.from(body, 'base64url').toString('utf8')) as T;
    if (typeof decoded.exp !== 'number' || decoded.exp < Math.floor(Date.now() / 1000)) {
      return null;
    }
    return decoded;
  } catch {
    return null;
  }
}

interface StoredAdminCredential {
  username: string;
  salt: string;
  hash: string;
  claimedAt: string;
}

function readAdminCredential(): StoredAdminCredential | null {
  try {
    if (!fs.existsSync(ADMIN_AUTH_FILE)) return null;
    const raw = fs.readFileSync(ADMIN_AUTH_FILE, 'utf8');
    const parsed = JSON.parse(raw) as StoredAdminCredential;
    if (parsed.username && parsed.salt && parsed.hash) return parsed;
    return null;
  } catch {
    return null;
  }
}

function getEnvAdminCreds(): { username: string; passcode: string } | null {
  const username = (process.env.ADMIN_USERNAME || '').trim();
  const passcode = (process.env.ADMIN_PASSCODE || '').trim();
  if (username && passcode) return { username, passcode };
  return null;
}

function readJsonList<T>(filePath: string): T[] {
  try {
    if (!fs.existsSync(filePath)) return [];
    const raw = fs.readFileSync(filePath, 'utf8');
    const parsed = JSON.parse(raw);
    return Array.isArray(parsed) ? parsed : [];
  } catch {
    return [];
  }
}

function writeJsonList<T>(filePath: string, data: T[]): void {
  fs.writeFileSync(filePath, JSON.stringify(data, null, 2), 'utf8');
}

function sanitizeKey(key: string): string | null {
  if (!key || typeof key !== 'string') return null;
  if (!/^[a-zA-Z0-9_.-]+$/.test(key)) return null;
  const resolved = path.resolve(UPLOADS_DIR, key);
  if (!resolved.startsWith(UPLOADS_DIR + path.sep)) return null;
  return resolved;
}

// --- Auth Middlewares ---
interface AdminTokenPayload {
  role: 'admin';
  username: string;
  exp: number;
}

function extractAdminToken(req: Request): AdminTokenPayload | null {
  const authHeader = req.headers.authorization;
  if (!authHeader || !authHeader.startsWith('Bearer ')) return null;
  const token = authHeader.slice(7).trim();
  const decoded = verifyToken<AdminTokenPayload>(token, SESSION_SECRET);
  if (!decoded || decoded.role !== 'admin') return null;
  return decoded;
}

function requireAdmin(req: Request, res: Response, next: NextFunction) {
  const admin = extractAdminToken(req);
  if (!admin) {
    return res.status(401).json({ error: 'Unauthorized administrator session.' });
  }
  (req as Request & { adminUser?: AdminTokenPayload }).adminUser = admin;
  return next();
}

async function verifyFirebaseBearer(req: Request): Promise<{ uid: string; email?: string; email_verified?: boolean } | null> {
  if (!firebaseAdminAuth) return null;
  const authHeader = req.headers['x-firebase-token'] || req.headers.authorization;
  if (typeof authHeader !== 'string') return null;
  const raw = authHeader.startsWith('Bearer ') ? authHeader.slice(7).trim() : authHeader.trim();
  if (!raw) return null;
  try {
    const decoded = await firebaseAdminAuth.verifyIdToken(raw);
    return {
      uid: decoded.uid,
      email: decoded.email,
      email_verified: decoded.email_verified,
    };
  } catch {
    return null;
  }
}

// --- Multer Upload Config ---
const ALLOWED_MIME_PREFIXES = ['image/', 'video/', 'audio/'];
const ALLOWED_EXACT_MIMES = new Set([
  'application/pdf',
  'application/msword',
  'application/vnd.openxmlformats-officedocument.wordprocessingml.document',
  'text/plain',
]);

const upload = multer({
  storage: multer.diskStorage({
    destination: (_req, _file, cb) => cb(null, UPLOADS_DIR),
    filename: (_req, file, cb) => {
      const ext = path.extname(file.originalname).replace(/[^a-zA-Z0-9.]/g, '').slice(0, 12);
      const unique = `${Date.now()}_${crypto.randomBytes(8).toString('hex')}${ext}`;
      cb(null, unique);
    },
  }),
  limits: {
    fileSize: 100 * 1024 * 1024, // 100 MB max
  },
  fileFilter: (_req, file, cb) => {
    const mime = file.mimetype || '';
    const isAllowed =
      ALLOWED_MIME_PREFIXES.some((prefix) => mime.startsWith(prefix)) || ALLOWED_EXACT_MIMES.has(mime);
    if (!isAllowed) {
      return cb(new Error('Unsupported file type. Allowed: video, image, audio, PDF, or document files.'));
    }
    return cb(null, true);
  },
});

async function startServer() {
  const app = express();
  app.use(express.json({ limit: '1mb' }));

  // --- Admin Auth Endpoints ---
  app.get('/api/admin/auth/status', (_req, res) => {
    const envCreds = getEnvAdminCreds();
    if (envCreds) {
      return res.json({ configured: true, source: 'env' });
    }
    const stored = readAdminCredential();
    return res.json({
      configured: Boolean(stored),
      source: stored ? 'claimed' : 'unconfigured',
    });
  });

  app.post('/api/admin/auth/setup', (req, res) => {
    if (getEnvAdminCreds() || readAdminCredential()) {
      return res.status(409).json({ error: 'Administrator credentials are already configured.' });
    }
    const { username, password } = req.body ?? {};
    if (
      typeof username !== 'string' ||
      username.trim().length < 3 ||
      username.trim().length > 64 ||
      typeof password !== 'string' ||
      password.length < 8 ||
      password.length > 128
    ) {
      return res.status(400).json({
        error: 'Username must be 3-64 characters and password must be 8-128 characters.',
      });
    }
    const cleanUser = username.trim();
    const { salt, hash } = hashPassword(password);
    const record: StoredAdminCredential = {
      username: cleanUser,
      salt,
      hash,
      claimedAt: new Date().toISOString(),
    };
    fs.writeFileSync(ADMIN_AUTH_FILE, JSON.stringify(record, null, 2), 'utf8');
    const token = signToken({ role: 'admin', username: cleanUser }, SESSION_SECRET, 60 * 60 * 12);
    return res.json({ ok: true, token, username: cleanUser });
  });

  app.post('/api/admin/auth/login', (req, res) => {
    const { username, password } = req.body ?? {};
    if (typeof username !== 'string' || typeof password !== 'string') {
      return res.status(400).json({ error: 'Username and password are required.' });
    }
    const inputUser = username.trim();
    const envCreds = getEnvAdminCreds();

    if (envCreds) {
      const userOk = safeEqualStr(inputUser, envCreds.username);
      const passOk = safeEqualStr(password, envCreds.passcode);
      if (!userOk || !passOk) {
        return res.status(401).json({ error: 'Invalid administrator credentials.' });
      }
      const token = signToken({ role: 'admin', username: envCreds.username }, SESSION_SECRET, 60 * 60 * 12);
      return res.json({ ok: true, token, username: envCreds.username });
    }

    const stored = readAdminCredential();
    if (!stored) {
      return res.status(409).json({ error: 'Admin account not yet initialized. Complete setup first.' });
    }
    const userOk = safeEqualStr(inputUser, stored.username);
    const { hash } = hashPassword(password, stored.salt);
    const passOk = safeEqualStr(hash, stored.hash);
    if (!userOk || !passOk) {
      return res.status(401).json({ error: 'Invalid administrator credentials.' });
    }
    const token = signToken({ role: 'admin', username: stored.username }, SESSION_SECRET, 60 * 60 * 12);
    return res.json({ ok: true, token, username: stored.username });
  });

  const ADMIN_ALLOWED_EMAILS = new Set([
    'aruljothiautoconsulting@gmail.com',
    'srisabarinathan2007@gmail.com',
  ]);

  app.post('/api/admin/auth/google', async (req, res) => {
    const fbUser = await verifyFirebaseBearer(req);
    if (!fbUser || !fbUser.email || !fbUser.email_verified) {
      return res.status(401).json({ error: 'Verified Google account required.' });
    }
    const emailLower = fbUser.email.toLowerCase();
    if (!ADMIN_ALLOWED_EMAILS.has(emailLower)) {
      return res.status(403).json({ error: 'This Google account is not authorized for studio admin access.' });
    }
    const token = signToken({ role: 'admin', username: emailLower }, SESSION_SECRET, 60 * 60 * 12);
    return res.json({ ok: true, token, username: emailLower });
  });

  app.get('/api/admin/auth/me', requireAdmin, (req, res) => {
    const admin = (req as Request & { adminUser?: AdminTokenPayload }).adminUser;
    return res.json({ authenticated: true, username: admin?.username });
  });

  // --- File Upload & Authorized Streaming ---
  app.post('/api/files/upload', (req, res, next) => {
    upload.single('file')(req, res, (err) => {
      if (err) {
        return res.status(400).json({ error: err.message || 'File upload failed.' });
      }
      return next();
    });
  }, async (req, res) => {
    const admin = extractAdminToken(req);
    const fbUser = admin ? null : await verifyFirebaseBearer(req);
    if (!admin && !fbUser) {
      if (req.file) {
        fs.unlink(req.file.path, () => {});
      }
      return res.status(401).json({ error: 'Authentication required to upload project files.' });
    }
    if (!req.file) {
      return res.status(400).json({ error: 'No file provided.' });
    }
    return res.json({
      ok: true,
      storageKey: req.file.filename,
      fileName: req.file.originalname,
      mimeType: req.file.mimetype,
      fileSize: req.file.size,
      uploadedBy: admin ? 'admin' : fbUser?.uid,
    });
  });

  app.post('/api/files/authorize', async (req, res) => {
    const { storageKey } = req.body ?? {};
    const resolved = sanitizeKey(storageKey);
    if (!resolved || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File not found.' });
    }
    const admin = extractAdminToken(req);
    const fbUser = admin ? null : await verifyFirebaseBearer(req);
    if (!admin && !fbUser) {
      return res.status(401).json({ error: 'Authentication required.' });
    }
    const streamToken = signToken(
      { key: storageKey, actor: admin ? 'admin' : fbUser?.uid },
      STREAM_SECRET,
      60 * 30 // 30 minutes
    );
    return res.json({
      url: `/api/files/stream/${encodeURIComponent(storageKey)}?token=${encodeURIComponent(streamToken)}`,
    });
  });

  app.get('/api/files/stream/:storageKey', async (req, res) => {
    const storageKey = String(req.params.storageKey || '');
    const resolved = sanitizeKey(storageKey);
    if (!resolved || !fs.existsSync(resolved)) {
      return res.status(404).json({ error: 'File not found.' });
    }

    const tokenParam = typeof req.query.token === 'string' ? req.query.token : '';
    const tokenPayload = verifyToken<{ key: string; actor: string; exp: number }>(tokenParam, STREAM_SECRET);
    const admin = !tokenPayload ? extractAdminToken(req) : null;
    const fbUser = !tokenPayload && !admin ? await verifyFirebaseBearer(req) : null;

    if ((!tokenPayload || tokenPayload.key !== storageKey) && !admin && !fbUser) {
      return res.status(401).json({ error: 'Unauthorized media access.' });
    }

    const stat = fs.statSync(resolved);
    const downloadName = typeof req.query.download === 'string' ? req.query.download.replace(/[^a-zA-Z0-9._-]/g, '_') : '';
    if (downloadName) {
      res.setHeader('Content-Disposition', `attachment; filename="${downloadName}"`);
    }

    const range = req.headers.range;
    if (range) {
      const parts = range.replace(/bytes=/, '').split('-');
      const start = parseInt(parts[0], 10);
      const end = parts[1] ? parseInt(parts[1], 10) : stat.size - 1;
      if (isNaN(start) || start >= stat.size || end >= stat.size) {
        return res.status(416).send('Requested range not satisfiable');
      }
      const chunkSize = end - start + 1;
      res.writeHead(206, {
        'Content-Range': `bytes ${start}-${end}/${stat.size}`,
        'Accept-Ranges': 'bytes',
        'Content-Length': chunkSize,
      });
      return fs.createReadStream(resolved, { start, end }).pipe(res);
    }

    res.setHeader('Content-Length', stat.size);
    return res.sendFile(resolved);
  });

  app.delete('/api/files/:storageKey', async (req, res) => {
    const storageKey = String(req.params.storageKey || '');
    const resolved = sanitizeKey(storageKey);
    if (!resolved) {
      return res.status(400).json({ error: 'Invalid file key.' });
    }
    const admin = extractAdminToken(req);
    const fbUser = admin ? null : await verifyFirebaseBearer(req);
    if (!admin && !fbUser) {
      return res.status(401).json({ error: 'Unauthorized.' });
    }
    if (fs.existsSync(resolved)) {
      fs.unlinkSync(resolved);
    }
    return res.json({ ok: true });
  });

  // --- Guest Booking Queue (for visitors submitting before Google sign-in) ---
  interface GuestBookingRecord {
    bookingCode: string;
    clientName: string;
    clientEmail: string;
    whatsapp: string;
    serviceName: string;
    projectTitle: string;
    preferredDate: string;
    location: string;
    budget: string;
    description: string;
    referenceNote?: string;
    status: string;
    createdAt: string;
  }

  app.post('/api/bookings/guest', (req, res) => {
    const b = req.body ?? {};
    const clientName = typeof b.clientName === 'string' ? b.clientName.trim() : '';
    const clientEmail = typeof b.clientEmail === 'string' ? b.clientEmail.trim().toLowerCase() : '';
    const whatsapp = typeof b.whatsapp === 'string' ? b.whatsapp.trim() : '';
    const serviceName = typeof b.serviceName === 'string' ? b.serviceName.trim() : '';
    const preferredDate = typeof b.preferredDate === 'string' ? b.preferredDate.trim() : '';
    const location = typeof b.location === 'string' ? b.location.trim() : '';
    const budget = typeof b.budget === 'string' ? b.budget.trim() : '';
    const description = typeof b.description === 'string' ? b.description.trim() : '';

    if (
      clientName.length < 2 ||
      !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(clientEmail) ||
      whatsapp.length < 7 ||
      serviceName.length < 2 ||
      preferredDate.length < 4 ||
      location.length < 2 ||
      description.length < 5
    ) {
      return res.status(400).json({ error: 'Please complete all required booking fields accurately.' });
    }

    const bookingCode = `TPH-${crypto.randomBytes(3).toString('hex').toUpperCase()}`;
    const record: GuestBookingRecord = {
      bookingCode,
      clientName: clientName.slice(0, 120),
      clientEmail: clientEmail.slice(0, 160),
      whatsapp: whatsapp.slice(0, 30),
      serviceName: serviceName.slice(0, 100),
      projectTitle: `${serviceName.slice(0, 60)} — ${clientName.slice(0, 40)}`,
      preferredDate: preferredDate.slice(0, 32),
      location: location.slice(0, 160),
      budget: (budget || 'Contact for Pricing').slice(0, 80),
      description: description.slice(0, 4000),
      status: 'Booking Received',
      createdAt: new Date().toISOString(),
    };

    const existing = readJsonList<GuestBookingRecord>(GUEST_BOOKINGS_FILE);
    existing.unshift(record);
    writeJsonList(GUEST_BOOKINGS_FILE, existing);

    return res.status(201).json({ ok: true, bookingCode, booking: record });
  });

  app.get('/api/bookings/guest', requireAdmin, (_req, res) => {
    const list = readJsonList<GuestBookingRecord>(GUEST_BOOKINGS_FILE);
    return res.json({ bookings: list });
  });

  app.delete('/api/bookings/guest/:bookingCode', requireAdmin, (req, res) => {
    const code = String(req.params.bookingCode || '');
    const list = readJsonList<GuestBookingRecord>(GUEST_BOOKINGS_FILE);
    const filtered = list.filter((b) => b.bookingCode !== code);
    writeJsonList(GUEST_BOOKINGS_FILE, filtered);
    return res.json({ ok: true });
  });

  app.post('/api/bookings/claim', async (req, res) => {
    const fbUser = await verifyFirebaseBearer(req);
    if (!fbUser || !fbUser.email || !fbUser.email_verified) {
      return res.status(401).json({ error: 'Verified Google account required to claim bookings.' });
    }
    const email = fbUser.email.toLowerCase();
    const list = readJsonList<GuestBookingRecord>(GUEST_BOOKINGS_FILE);
    const matching = list.filter((b) => b.clientEmail.toLowerCase() === email);
    if (matching.length > 0) {
      const remaining = list.filter((b) => b.clientEmail.toLowerCase() !== email);
      writeJsonList(GUEST_BOOKINGS_FILE, remaining);
    }
    return res.json({ bookings: matching });
  });

  // --- Guest Contact Form ---
  interface GuestContactRecord {
    id: string;
    name: string;
    email: string;
    phone: string;
    message: string;
    createdAt: string;
  }

  app.post('/api/contact', (req, res) => {
    const b = req.body ?? {};
    const name = typeof b.name === 'string' ? b.name.trim() : '';
    const email = typeof b.email === 'string' ? b.email.trim() : '';
    const phone = typeof b.phone === 'string' ? b.phone.trim() : '';
    const message = typeof b.message === 'string' ? b.message.trim() : '';
    if (name.length < 2 || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email) || message.length < 5) {
      return res.status(400).json({ error: 'Please provide your name, valid email, and message.' });
    }
    const entry: GuestContactRecord = {
      id: `MSG-${crypto.randomBytes(3).toString('hex').toUpperCase()}`,
      name: name.slice(0, 120),
      email: email.slice(0, 160),
      phone: phone.slice(0, 30),
      message: message.slice(0, 2000),
      createdAt: new Date().toISOString(),
    };
    const existing = readJsonList<GuestContactRecord>(GUEST_CONTACTS_FILE);
    existing.unshift(entry);
    writeJsonList(GUEST_CONTACTS_FILE, existing);
    return res.status(201).json({ ok: true, id: entry.id });
  });

  app.get('/api/contact', requireAdmin, (_req, res) => {
    const list = readJsonList<GuestContactRecord>(GUEST_CONTACTS_FILE);
    return res.json({ messages: list });
  });

  // --- Vite Dev Middleware / Production Static Serving ---
  if (process.env.NODE_ENV !== 'production') {
    const vite = await createViteServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(ROOT_DIR, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      res.sendFile(path.resolve(distDir, 'index.html'));
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`THE POWER HOUSE server running at http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Server startup error:', err);
  process.exit(1);
});
