import {
  addDoc,
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  onSnapshot,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  updateDoc,
  where,
} from 'firebase/firestore';
import { auth, db } from './firebase';
import type {
  BookingOrder,
  FileCategory,
  NotificationItem,
  OrderStatus,
  PortfolioItem,
  ProjectFileRecord,
  TeamMember,
  UserProfile,
} from '../types';

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

export function generateBookingCode(): string {
  const chars = 'ABCDEFGHJKLMNPQRSTUVWXYZ23456789';
  let suffix = '';
  for (let i = 0; i < 6; i++) {
    suffix += chars[Math.floor(Math.random() * chars.length)];
  }
  return `TPH-${suffix}`;
}

// --- Bookings & Orders ---
export async function createAuthenticatedBooking(input: {
  clientUid: string;
  clientName: string;
  clientEmail: string;
  whatsapp: string;
  serviceName: string;
  projectTitle?: string;
  preferredDate: string;
  location: string;
  budget: string;
  description: string;
  bookingCode?: string;
}): Promise<{ id: string; bookingCode: string }> {
  const path = 'bookings';
  const bookingCode = (input.bookingCode || generateBookingCode()).slice(0, 32);
  try {
    const docRef = await addDoc(collection(db, path), {
      bookingCode,
      clientUid: input.clientUid,
      clientName: input.clientName.trim().slice(0, 120),
      clientEmail: input.clientEmail.trim().slice(0, 160),
      whatsapp: input.whatsapp.trim().slice(0, 30),
      serviceName: input.serviceName.trim().slice(0, 100),
      projectTitle: (input.projectTitle || `${input.serviceName} — ${input.clientName}`)
        .trim()
        .slice(0, 160),
      preferredDate: input.preferredDate.trim().slice(0, 32),
      deadline: '',
      location: input.location.trim().slice(0, 160),
      budget: (input.budget || 'Contact for Pricing').trim().slice(0, 80),
      description: input.description.trim().slice(0, 4000),
      assignedTeamMember: 'Unassigned',
      revisionNote: '',
      status: 'Booking Received',
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      recipientRole: 'admin',
      recipientUid: 'admin',
      title: 'New Booking Received',
      message: `${input.clientName} booked ${input.serviceName} (${bookingCode}).`,
      type: 'booking_new',
      bookingId: docRef.id,
      read: false,
    });

    await createNotification({
      recipientRole: 'client',
      recipientUid: input.clientUid,
      title: 'Booking Received',
      message: `Your booking ${bookingCode} for ${input.serviceName} has been received.`,
      type: 'booking_received',
      bookingId: docRef.id,
      read: false,
    }).catch(() => {
      // Client cannot self-create client notifications if rule restricts; admin creates on status updates.
    });

    return { id: docRef.id, bookingCode };
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeClientBookings(
  clientUid: string,
  onData: (items: BookingOrder[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'bookings';
  const q = query(
    collection(db, path),
    where('clientUid', '==', clientUid),
    orderBy('createdAt', 'desc'),
    limit(100)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookingOrder, 'id'>) })));
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export function subscribeAllBookings(
  onData: (items: BookingOrder[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'bookings';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<BookingOrder, 'id'>) })));
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function adminUpdateBooking(
  bookingId: string,
  booking: BookingOrder,
  updates: Partial<{
    status: OrderStatus;
    deadline: string;
    assignedTeamMember: string;
    projectTitle: string;
  }>
): Promise<void> {
  const path = `bookings/${bookingId}`;
  try {
    const nextStatus = updates.status ?? booking.status;
    await updateDoc(doc(db, 'bookings', bookingId), {
      status: nextStatus,
      deadline: (updates.deadline ?? booking.deadline ?? '').slice(0, 32),
      assignedTeamMember: (updates.assignedTeamMember ?? booking.assignedTeamMember ?? 'Unassigned').slice(0, 120),
      projectTitle: (updates.projectTitle ?? booking.projectTitle).slice(0, 160),
      updatedAt: serverTimestamp(),
    });

    if (updates.status && updates.status !== booking.status) {
      await createNotification({
        recipientRole: 'client',
        recipientUid: booking.clientUid,
        title: `Project Status: ${updates.status}`,
        message: `Order ${booking.bookingCode} (${booking.projectTitle}) moved to ${updates.status}.`,
        type: 'status_update',
        bookingId,
        read: false,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function clientRequestRevision(
  booking: BookingOrder,
  revisionNote: string
): Promise<void> {
  const path = `bookings/${booking.id}`;
  try {
    await updateDoc(doc(db, 'bookings', booking.id), {
      status: 'Revision Requested',
      revisionNote: revisionNote.trim().slice(0, 1000),
      updatedAt: serverTimestamp(),
    });

    await createNotification({
      recipientRole: 'admin',
      recipientUid: 'admin',
      title: 'Client Revision Requested',
      message: `${booking.clientName} requested a revision on ${booking.bookingCode}.`,
      type: 'revision_requested',
      bookingId: booking.id,
      read: false,
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

// --- Internal Admin Notes ---
export async function getBookingInternalNotes(bookingId: string): Promise<string> {
  const path = `booking_notes/${bookingId}`;
  try {
    const snap = await getDoc(doc(db, 'booking_notes', bookingId));
    if (!snap.exists()) return '';
    return (snap.data().notes as string) || '';
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveBookingInternalNotes(
  bookingId: string,
  notes: string,
  updatedBy: string
): Promise<void> {
  const path = `booking_notes/${bookingId}`;
  try {
    await setDoc(doc(db, 'booking_notes', bookingId), {
      bookingId,
      notes: notes.slice(0, 4000),
      updatedBy: updatedBy.slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}

// --- Clients (Admin Only) ---
export async function listAllClients(): Promise<UserProfile[]> {
  const path = 'users';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((d) => d.data() as UserProfile);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

// --- Project Files ---
export async function createProjectFileRecord(input: {
  bookingId: string;
  clientUid: string;
  uploadedByUid: string;
  uploaderRole: 'client' | 'admin';
  category: FileCategory;
  title: string;
  description?: string;
  fileName: string;
  mimeType: string;
  fileSize: number;
  storageKey: string;
  isPublished: boolean;
  allowDownload: boolean;
}): Promise<string> {
  const path = 'project_files';
  try {
    const docRef = await addDoc(collection(db, path), {
      bookingId: input.bookingId,
      clientUid: input.clientUid,
      uploadedByUid: input.uploadedByUid,
      uploaderRole: input.uploaderRole,
      category: input.category,
      title: input.title.trim().slice(0, 160),
      description: (input.description || '').trim().slice(0, 1000),
      fileName: input.fileName.slice(0, 255),
      mimeType: input.mimeType.slice(0, 120),
      fileSize: input.fileSize,
      storageKey: input.storageKey.slice(0, 500),
      isPublished: input.category === 'Raw Footage' ? false : input.isPublished,
      allowDownload: input.allowDownload,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });

    if (input.uploaderRole === 'client') {
      await createNotification({
        recipientRole: 'admin',
        recipientUid: 'admin',
        title: 'New Client Reference Upload',
        message: `Uploaded "${input.title}" (${input.category}).`,
        type: 'reference_upload',
        bookingId: input.bookingId,
        read: false,
      });
    } else if (input.isPublished && input.category !== 'Raw Footage') {
      await createNotification({
        recipientRole: 'client',
        recipientUid: input.clientUid,
        title: `${input.category} Published`,
        message: `"${input.title}" is now available in your Project Files.`,
        type: 'file_published',
        bookingId: input.bookingId,
        read: false,
      });
    }

    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeClientProjectFiles(
  clientUid: string,
  onData: (files: ProjectFileRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'project_files';
  // Query separate streams that satisfy Firestore security rules without needing client filtering
  const qClientRefs = query(
    collection(db, path),
    where('clientUid', '==', clientUid),
    where('uploaderRole', '==', 'client'),
    limit(150)
  );
  const qPublishedAdmin = query(
    collection(db, path),
    where('clientUid', '==', clientUid),
    where('isPublished', '==', true),
    where('category', 'in', [
      'Reference Videos',
      'Preview Videos',
      'Final Edited Videos',
      'Project Assets',
      'Photographs',
      'Inspiration Images',
      'Audio References',
      'Project Documents',
    ]),
    limit(150)
  );

  let clientRefs: ProjectFileRecord[] = [];
  let publishedAdmin: ProjectFileRecord[] = [];

  const emit = () => {
    const merged = new Map<string, ProjectFileRecord>();
    [...clientRefs, ...publishedAdmin].forEach((item) => merged.set(item.id, item));
    onData(Array.from(merged.values()));
  };

  const unsub1 = onSnapshot(
    qClientRefs,
    (snap) => {
      clientRefs = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ProjectFileRecord, 'id'>),
      }));
      emit();
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  const unsub2 = onSnapshot(
    qPublishedAdmin,
    (snap) => {
      publishedAdmin = snap.docs.map((d) => ({
        id: d.id,
        ...(d.data() as Omit<ProjectFileRecord, 'id'>),
      }));
      emit();
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );

  return () => {
    unsub1();
    unsub2();
  };
}

export function subscribeAllProjectFilesAdmin(
  onData: (files: ProjectFileRecord[]) => void,
  onError?: (err: Error) => void
): () => void {
  const path = 'project_files';
  const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(250));
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<ProjectFileRecord, 'id'>) })));
    },
    (err) => {
      if (onError) onError(err);
      else handleFirestoreError(err, OperationType.LIST, path);
    }
  );
}

export async function updateProjectFileVisibility(
  file: ProjectFileRecord,
  updates: { isPublished: boolean; allowDownload?: boolean }
): Promise<void> {
  const path = `project_files/${file.id}`;
  const safePublished = file.category === 'Raw Footage' ? false : updates.isPublished;
  try {
    await updateDoc(doc(db, 'project_files', file.id), {
      isPublished: safePublished,
      allowDownload: updates.allowDownload ?? file.allowDownload,
      updatedAt: serverTimestamp(),
    });

    if (safePublished && !file.isPublished) {
      await createNotification({
        recipientRole: 'client',
        recipientUid: file.clientUid,
        title: `${file.category} Published`,
        message: `"${file.title}" is now visible in your Project Files.`,
        type: 'file_published',
        bookingId: file.bookingId,
        read: false,
      });
    }
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteProjectFileRecord(fileId: string): Promise<void> {
  const path = `project_files/${fileId}`;
  try {
    await deleteDoc(doc(db, 'project_files', fileId));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Portfolio & Team ---
export async function fetchPortfolioItems(): Promise<PortfolioItem[]> {
  const path = 'portfolio';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(50));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<PortfolioItem, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createPortfolioItem(
  item: Omit<PortfolioItem, 'id' | 'createdAt'>
): Promise<string> {
  const path = 'portfolio';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...item,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deletePortfolioItem(id: string): Promise<void> {
  const path = `portfolio/${id}`;
  try {
    await deleteDoc(doc(db, 'portfolio', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchTeamMembers(): Promise<TeamMember[]> {
  const path = 'team';
  try {
    const q = query(collection(db, path), orderBy('orderIndex', 'asc'), limit(30));
    const snap = await getDocs(q);
    return snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<TeamMember, 'id'>) }));
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function createTeamMember(
  member: Omit<TeamMember, 'id' | 'createdAt'>
): Promise<string> {
  const path = 'team';
  try {
    const docRef = await addDoc(collection(db, path), {
      ...member,
      createdAt: serverTimestamp(),
    });
    return docRef.id;
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function deleteTeamMember(id: string): Promise<void> {
  const path = `team/${id}`;
  try {
    await deleteDoc(doc(db, 'team', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

// --- Notifications ---
export async function createNotification(
  input: Omit<NotificationItem, 'id' | 'createdAt'>
): Promise<void> {
  const path = 'notifications';
  try {
    await addDoc(collection(db, path), {
      recipientRole: input.recipientRole,
      recipientUid: input.recipientUid,
      title: input.title.slice(0, 140),
      message: input.message.slice(0, 500),
      type: input.type.slice(0, 60),
      bookingId: (input.bookingId || '').slice(0, 128),
      read: input.read,
      createdAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export function subscribeNotifications(
  role: 'client' | 'admin',
  uid: string,
  onData: (items: NotificationItem[]) => void
): () => void {
  const path = 'notifications';
  const q = query(
    collection(db, path),
    where('recipientRole', '==', role),
    where('recipientUid', '==', role === 'admin' ? 'admin' : uid),
    orderBy('createdAt', 'desc'),
    limit(50)
  );
  return onSnapshot(
    q,
    (snap) => {
      onData(snap.docs.map((d) => ({ id: d.id, ...(d.data() as Omit<NotificationItem, 'id'>) })));
    },
    (err) => {
      console.warn('Notification subscription error:', err.message);
    }
  );
}

export async function markNotificationRead(id: string): Promise<void> {
  const path = `notifications/${id}`;
  try {
    await updateDoc(doc(db, 'notifications', id), { read: true });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}
