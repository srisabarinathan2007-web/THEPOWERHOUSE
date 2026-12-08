import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  User,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import { auth, db, googleProvider } from './firebase';
import { handleFirestoreError, OperationType, createNotification } from './firestore';
import type { UserProfile } from '../types';

export const BOOTSTRAPPED_ADMIN_EMAILS = [
  'aruljothiautoconsulting@gmail.com',
  'srisabarinathan2007@gmail.com',
];

const inFlightProfileLoads = new Map<string, Promise<UserProfile>>();

export function subscribeAuth(callback: (user: User | null) => void): () => void {
  return onAuthStateChanged(auth, callback);
}

export async function signInWithGoogle(): Promise<User> {
  const result = await signInWithPopup(auth, googleProvider);
  return result.user;
}

export async function signOutClient(): Promise<void> {
  await signOut(auth);
}

export async function ensureClientProfile(user: User): Promise<UserProfile> {
  const existingPromise = inFlightProfileLoads.get(user.uid);
  if (existingPromise) {
    return existingPromise;
  }

  const loadPromise = (async () => {
    const path = `users/${user.uid}`;
    try {
      const ref = doc(db, 'users', user.uid);
      const snap = await getDoc(ref);
      if (snap.exists()) {
        return snap.data() as UserProfile;
      }

      const cleanName = (user.displayName || user.email?.split('@')[0] || 'Client').slice(0, 120);
      const cleanEmail = (user.email || '').slice(0, 160);
      const profile: UserProfile = {
        uid: user.uid,
        displayName: cleanName,
        email: cleanEmail,
        phone: '',
        company: '',
        photoURL: (user.photoURL || '').slice(0, 500),
        role: 'client',
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      };
      try {
        await setDoc(ref, profile);
      } catch (writeErr) {
        const checkSnap = await getDoc(ref).catch(() => null);
        if (checkSnap && checkSnap.exists()) {
          return checkSnap.data() as UserProfile;
        }
        throw writeErr;
      }

      try {
        await createNotification({
          recipientRole: 'admin',
          recipientUid: 'admin',
          title: 'New Client Registered',
          message: `${cleanName} (${cleanEmail}) joined the client portal.`,
          type: 'client_registered',
          read: false,
        });
      } catch (notifErr) {
        console.warn('Welcome notification skipped:', notifErr);
      }

      return profile;
    } catch (error) {
      handleFirestoreError(error, OperationType.WRITE, path);
    } finally {
      inFlightProfileLoads.delete(user.uid);
    }
  })();

  inFlightProfileLoads.set(user.uid, loadPromise);
  return loadPromise;
}

export async function updateClientProfile(
  uid: string,
  updates: { displayName: string; phone?: string; company?: string }
): Promise<void> {
  const path = `users/${uid}`;
  try {
    const ref = doc(db, 'users', uid);
    await updateDoc(ref, {
      displayName: updates.displayName.trim().slice(0, 120),
      phone: (updates.phone || '').trim().slice(0, 30),
      company: (updates.company || '').trim().slice(0, 120),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function checkIsGoogleAdmin(user: User | null): Promise<boolean> {
  if (!user || !user.emailVerified) return false;
  if (
    user.email &&
    BOOTSTRAPPED_ADMIN_EMAILS.some(
      (allowed) => allowed.toLowerCase() === user.email?.toLowerCase()
    )
  ) {
    return true;
  }
  try {
    const adminSnap = await getDoc(doc(db, 'admins', user.uid));
    return adminSnap.exists();
  } catch {
    return false;
  }
}

export async function getFirebaseIdToken(): Promise<string | null> {
  if (!auth.currentUser) return null;
  return auth.currentUser.getIdToken();
}
