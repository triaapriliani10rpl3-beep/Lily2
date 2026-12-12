import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  browserLocalPersistence,
  browserSessionPersistence,
  createUserWithEmailAndPassword,
  GoogleAuthProvider,
  onAuthStateChanged,
  sendEmailVerification,
  sendPasswordResetEmail,
  setPersistence,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
  User,
} from 'firebase/auth';
import { auth } from '../lib/firebase';
import { ensureUserProfile, fetchUserProfile, logActivity } from '../services/storageService';
import { UserProfile } from '../types/storage';
import { translateFirebaseAuthError } from '../utils/formatters';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  profileLoading: boolean;
  emailVerified: boolean;
  loginWithEmail: (email: string, password: string, rememberMe: boolean) => Promise<void>;
  registerWithEmail: (name: string, email: string, password: string) => Promise<void>;
  loginWithGoogle: (rememberMe?: boolean) => Promise<void>;
  resetPassword: (email: string) => Promise<void>;
  logout: () => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  reloadProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [profileLoading, setProfileLoading] = useState(false);

  const loadOrCreateProfile = useCallback(async (user: User) => {
    setProfileLoading(true);
    try {
      if (!user.emailVerified) {
        setProfile(null);
        return;
      }
      const p = await ensureUserProfile({
        uid: user.uid,
        email: user.email || '',
        displayName: user.displayName || user.email?.split('@')[0] || 'Pengguna UNPAM',
        emailVerified: user.emailVerified,
      });
      setProfile(p);
    } catch (err) {
      console.error('Failed to load user profile:', err);
      setProfile(null);
    } finally {
      setProfileLoading(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (user) => {
      setFirebaseUser(user);
      if (user) {
        await loadOrCreateProfile(user);
      } else {
        setProfile(null);
      }
      setAuthReady(true);
    });
    return unsubscribe;
  }, [loadOrCreateProfile]);

  const loginWithEmail = useCallback(
    async (email: string, password: string, rememberMe: boolean) => {
      try {
        await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
        const cred = await signInWithEmailAndPassword(auth, email.trim(), password);
        if (cred.user.emailVerified) {
          const p = await ensureUserProfile({
            uid: cred.user.uid,
            email: cred.user.email || email,
            displayName: cred.user.displayName || email.split('@')[0],
            emailVerified: cred.user.emailVerified,
          });
          setProfile(p);
          await logActivity({
            userId: cred.user.uid,
            userName: p?.displayName || cred.user.displayName || email,
            userEmail: cred.user.email || email,
            action: 'login',
            targetType: 'auth',
            targetName: cred.user.email || email,
            details: 'Login menggunakan email dan password.',
          });
        }
      } catch (err) {
        throw new Error(translateFirebaseAuthError(err));
      }
    },
    [],
  );

  const registerWithEmail = useCallback(async (name: string, email: string, password: string) => {
    try {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      await updateProfile(cred.user, { displayName: name.trim() });
      await sendEmailVerification(cred.user);
    } catch (err) {
      throw new Error(translateFirebaseAuthError(err));
    }
  }, []);

  const loginWithGoogle = useCallback(async (rememberMe = true) => {
    try {
      await setPersistence(auth, rememberMe ? browserLocalPersistence : browserSessionPersistence);
      const provider = new GoogleAuthProvider();
      provider.setCustomParameters({ prompt: 'select_account' });
      const cred = await signInWithPopup(auth, provider);
      const p = await ensureUserProfile({
        uid: cred.user.uid,
        email: cred.user.email || '',
        displayName: cred.user.displayName || cred.user.email?.split('@')[0] || 'Pengguna Google',
        emailVerified: cred.user.emailVerified,
      });
      setProfile(p);
      if (cred.user.emailVerified) {
        await logActivity({
          userId: cred.user.uid,
          userName: p?.displayName || cred.user.displayName || 'Pengguna',
          userEmail: cred.user.email || '',
          action: 'login',
          targetType: 'auth',
          targetName: cred.user.email || cred.user.uid,
          details: 'Login menggunakan akun Google.',
        });
      }
    } catch (err) {
      throw new Error(translateFirebaseAuthError(err));
    }
  }, []);

  const resetPassword = useCallback(async (email: string) => {
    try {
      await sendPasswordResetEmail(auth, email.trim());
    } catch (err) {
      throw new Error(translateFirebaseAuthError(err));
    }
  }, []);

  const logout = useCallback(async () => {
    if (firebaseUser && profile) {
      try {
        await logActivity({
          userId: firebaseUser.uid,
          userName: profile.displayName,
          userEmail: profile.email,
          action: 'logout',
          targetType: 'auth',
          targetName: profile.email,
          details: 'Logout dari sesi LILY STORAGE.',
        });
      } catch {
        // Ignore activity log errors during sign-out
      }
    }
    await signOut(auth);
    setFirebaseUser(null);
    setProfile(null);
  }, [firebaseUser, profile]);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) throw new Error('Tidak ada pengguna yang sedang login.');
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshVerification = useCallback(async (): Promise<boolean> => {
    if (!auth.currentUser) return false;
    await auth.currentUser.reload();
    await auth.currentUser.getIdToken(true);
    const updatedUser = auth.currentUser;
    setFirebaseUser(updatedUser);
    if (updatedUser.emailVerified) {
      await loadOrCreateProfile(updatedUser);
      return true;
    }
    return false;
  }, [loadOrCreateProfile]);

  const reloadProfile = useCallback(async () => {
    if (!auth.currentUser) return;
    const p = await fetchUserProfile(auth.currentUser.uid);
    setProfile(p);
  }, []);

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        profileLoading,
        emailVerified: Boolean(firebaseUser?.emailVerified),
        loginWithEmail,
        registerWithEmail,
        loginWithGoogle,
        resetPassword,
        logout,
        resendVerification,
        refreshVerification,
        reloadProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) throw new Error('useAuth must be used within AuthProvider');
  return ctx;
}
