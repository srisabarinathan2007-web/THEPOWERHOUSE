import React, { createContext, useContext, useEffect, useState } from 'react';
import type { User } from 'firebase/auth';
import {
  checkIsGoogleAdmin,
  ensureClientProfile,
  signInWithGoogle,
  signOutClient,
  subscribeAuth,
} from '../firebase/auth';
import type { UserProfile } from '../types';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  clientProfile: UserProfile | null;
  isGoogleAdmin: boolean;
  adminToken: string | null;
  adminUsername: string | null;
  loginClientWithGoogle: () => Promise<User>;
  logoutClient: () => Promise<void>;
  setAdminSession: (token: string | null, username: string | null) => void;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [clientProfile, setClientProfile] = useState<UserProfile | null>(null);
  const [isGoogleAdmin, setIsGoogleAdmin] = useState(false);
  // Server-issued Admin Bearer token kept strictly in React memory (never localStorage)
  const [adminToken, setAdminToken] = useState<string | null>(null);
  const [adminUsername, setAdminUsername] = useState<string | null>(null);

  const loadUserSession = async (user: User) => {
    const [profile, adminFlag] = await Promise.all([
      ensureClientProfile(user),
      checkIsGoogleAdmin(user),
    ]);
    setClientProfile(profile);
    setIsGoogleAdmin(adminFlag);
    return { profile, adminFlag };
  };

  useEffect(() => {
    const unsubscribe = subscribeAuth(async (user) => {
      setFirebaseUser(user);
      if (user) {
        try {
          await loadUserSession(user);
        } catch (err) {
          console.error('Failed to load user profile:', err);
          setClientProfile(null);
          setIsGoogleAdmin(false);
        }
      } else {
        setClientProfile(null);
        setIsGoogleAdmin(false);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, []);

  const loginClientWithGoogle = async () => {
    const user = await signInWithGoogle();
    await loadUserSession(user);
    return user;
  };

  const logoutClient = async () => {
    await signOutClient();
    setClientProfile(null);
    setIsGoogleAdmin(false);
  };

  const setAdminSession = (token: string | null, username: string | null) => {
    setAdminToken(token);
    setAdminUsername(username);
  };

  const refreshProfile = async () => {
    if (!firebaseUser) return;
    const profile = await ensureClientProfile(firebaseUser);
    setClientProfile(profile);
  };

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        clientProfile,
        isGoogleAdmin,
        adminToken,
        adminUsername,
        loginClientWithGoogle,
        logoutClient,
        setAdminSession,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used inside AuthProvider');
  return ctx;
}
