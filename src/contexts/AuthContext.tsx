import React, { createContext, useCallback, useContext, useEffect, useState } from 'react';
import {
  User,
  createUserWithEmailAndPassword,
  onAuthStateChanged,
  reload,
  sendEmailVerification,
  sendPasswordResetEmail,
  signInWithEmailAndPassword,
  signInWithPopup,
  signOut,
  updateProfile,
} from 'firebase/auth';
import {
  doc,
  getDoc,
  increment,
  serverTimestamp,
  setDoc,
  updateDoc,
} from 'firebase/firestore';
import {
  BOOTSTRAPPED_ADMIN_EMAIL,
  OperationType,
  auth,
  clampText,
  db,
  googleProvider,
  handleFirestoreError,
  sanitizeId,
} from '../lib/firebase';
import type { SupportedLanguage, ThemeMode, UserProfile } from '../types/studio';

interface AuthContextValue {
  authReady: boolean;
  firebaseUser: User | null;
  profile: UserProfile | null;
  loadingProfile: boolean;
  isAdmin: boolean;
  theme: ThemeMode;
  toggleTheme: () => void;
  setThemeMode: (mode: ThemeMode) => void;
  signInWithGoogle: () => Promise<void>;
  signInWithEmail: (email: string, password: string) => Promise<void>;
  registerWithEmail: (displayName: string, email: string, password: string) => Promise<void>;
  sendResetPassword: (email: string) => Promise<void>;
  resendVerification: () => Promise<void>;
  refreshVerification: () => Promise<boolean>;
  signOutUser: () => Promise<void>;
  updatePreferences: (updates: {
    displayName?: string;
    defaultLanguage?: SupportedLanguage;
    defaultTone?: string;
    theme?: ThemeMode;
  }) => Promise<void>;
  recordGenerationUsage: (wordCount: number) => Promise<void>;
  refreshProfile: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | undefined>(undefined);

function getInitialTheme(): ThemeMode {
  if (typeof window === 'undefined') return 'light';
  const stored = window.localStorage.getItem('acs_theme');
  if (stored === 'dark' || stored === 'light') return stored;
  return 'light';
}

function getTodayDateString(): string {
  const now = new Date();
  const y = now.getFullYear();
  const m = String(now.getMonth() + 1).padStart(2, '0');
  const d = String(now.getDate()).padStart(2, '0');
  return `${y}-${m}-${d}`;
}

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [authReady, setAuthReady] = useState(false);
  const [firebaseUser, setFirebaseUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<UserProfile | null>(null);
  const [loadingProfile, setLoadingProfile] = useState(true);
  const [isAdmin, setIsAdmin] = useState(false);
  const [theme, setTheme] = useState<ThemeMode>(getInitialTheme);

  useEffect(() => {
    const root = document.documentElement;
    if (theme === 'dark') {
      root.classList.add('dark');
    } else {
      root.classList.remove('dark');
    }
    window.localStorage.setItem('acs_theme', theme);
  }, [theme]);

  const loadOrCreateProfile = useCallback(async (user: User, preferredTheme: ThemeMode) => {
    setLoadingProfile(true);
    try {
      const uid = sanitizeId(user.uid);
      const userPath = `users/${uid}`;
      const userRef = doc(db, 'users', uid);

      let adminFlag =
        Boolean(user.emailVerified) && user.email === BOOTSTRAPPED_ADMIN_EMAIL;

      if (!adminFlag && user.emailVerified) {
        try {
          const adminSnap = await getDoc(doc(db, 'admins', uid));
          if (adminSnap.exists()) {
            adminFlag = true;
          }
        } catch {
          // Non-admin read denial on /admins is expected for regular users
        }
      }

      let snap;
      try {
        snap = await getDoc(userRef);
      } catch (err) {
        handleFirestoreError(err, OperationType.GET, userPath);
      }

      if (snap && snap.exists()) {
        const data = snap.data() as UserProfile;
        setProfile(data);
        setIsAdmin(adminFlag || data.role === 'admin');
        if (data.theme === 'dark' || data.theme === 'light') {
          setTheme(data.theme);
        }
      } else if (user.emailVerified) {
        const fallbackName =
          user.displayName?.trim() ||
          user.email?.split('@')[0] ||
          'Creator';
        const newProfilePayload = {
          uid,
          email: clampText(user.email || `${uid}@example.com`, 256),
          displayName: clampText(fallbackName, 120),
          ...(user.photoURL ? { photoURL: clampText(user.photoURL, 500) } : {}),
          role: adminFlag ? 'admin' : 'user',
          totalGenerations: 0,
          totalWordsGenerated: 0,
          status: 'active',
          defaultLanguage: 'English' as SupportedLanguage,
          defaultTone: 'Professional',
          theme: preferredTheme,
          createdAt: serverTimestamp(),
          updatedAt: serverTimestamp(),
        };

        try {
          await setDoc(userRef, newProfilePayload);
          const createdSnap = await getDoc(userRef);
          if (createdSnap.exists()) {
            setProfile(createdSnap.data() as UserProfile);
          }
          setIsAdmin(adminFlag);
        } catch (err) {
          handleFirestoreError(err, OperationType.CREATE, userPath);
        }
      } else {
        setProfile(null);
        setIsAdmin(false);
      }
    } finally {
      setLoadingProfile(false);
    }
  }, []);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (user) => {
      setFirebaseUser(user);
      setAuthReady(true);
      if (user) {
        void loadOrCreateProfile(user, getInitialTheme());
      } else {
        setProfile(null);
        setIsAdmin(false);
        setLoadingProfile(false);
      }
    });
    return unsubscribe;
  }, [loadOrCreateProfile]);

  const refreshProfile = useCallback(async () => {
    if (!firebaseUser) return;
    await loadOrCreateProfile(firebaseUser, theme);
  }, [firebaseUser, loadOrCreateProfile, theme]);

  const setThemeMode = useCallback(
    (mode: ThemeMode) => {
      setTheme(mode);
      if (firebaseUser && firebaseUser.emailVerified && profile) {
        const uid = sanitizeId(firebaseUser.uid);
        void updateDoc(doc(db, 'users', uid), {
          theme: mode,
          updatedAt: serverTimestamp(),
        }).catch((err) => handleFirestoreError(err, OperationType.UPDATE, `users/${uid}`));
      }
    },
    [firebaseUser, profile],
  );

  const toggleTheme = useCallback(() => {
    setThemeMode(theme === 'light' ? 'dark' : 'light');
  }, [setThemeMode, theme]);

  const signInWithGoogle = useCallback(async () => {
    await signInWithPopup(auth, googleProvider);
  }, []);

  const signInWithEmail = useCallback(async (email: string, password: string) => {
    await signInWithEmailAndPassword(auth, email.trim(), password);
  }, []);

  const registerWithEmail = useCallback(
    async (displayName: string, email: string, password: string) => {
      const cred = await createUserWithEmailAndPassword(auth, email.trim(), password);
      if (displayName.trim()) {
        await updateProfile(cred.user, { displayName: displayName.trim() });
      }
      await sendEmailVerification(cred.user);
    },
    [],
  );

  const sendResetPassword = useCallback(async (email: string) => {
    await sendPasswordResetEmail(auth, email.trim());
  }, []);

  const resendVerification = useCallback(async () => {
    if (!auth.currentUser) return;
    await sendEmailVerification(auth.currentUser);
  }, []);

  const refreshVerification = useCallback(async () => {
    if (!auth.currentUser) return false;
    await reload(auth.currentUser);
    const verified = Boolean(auth.currentUser.emailVerified);
    if (verified) {
      await loadOrCreateProfile(auth.currentUser, theme);
    }
    return verified;
  }, [loadOrCreateProfile, theme]);

  const signOutUser = useCallback(async () => {
    await signOut(auth);
  }, []);

  const updatePreferences = useCallback(
    async (updates: {
      displayName?: string;
      defaultLanguage?: SupportedLanguage;
      defaultTone?: string;
      theme?: ThemeMode;
    }) => {
      if (!firebaseUser || !profile) return;
      const uid = sanitizeId(firebaseUser.uid);
      const path = `users/${uid}`;
      const payload: Record<string, unknown> = { updatedAt: serverTimestamp() };
      if (updates.displayName !== undefined) {
        payload.displayName = clampText(updates.displayName || 'Creator', 120);
      }
      if (updates.defaultLanguage !== undefined) {
        payload.defaultLanguage = updates.defaultLanguage;
      }
      if (updates.defaultTone !== undefined) {
        payload.defaultTone = clampText(updates.defaultTone, 60);
      }
      if (updates.theme !== undefined) {
        payload.theme = updates.theme;
        setTheme(updates.theme);
      }
      try {
        await updateDoc(doc(db, 'users', uid), payload);
        setProfile((prev) => (prev ? { ...prev, ...updates } : prev));
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, path);
      }
    },
    [firebaseUser, profile],
  );

  const recordGenerationUsage = useCallback(
    async (wordCount: number) => {
      if (!firebaseUser || !profile) return;
      const uid = sanitizeId(firebaseUser.uid);
      const safeWords = Math.max(0, Math.round(wordCount));

      const userPath = `users/${uid}`;
      try {
        await updateDoc(doc(db, 'users', uid), {
          totalGenerations: increment(1),
          totalWordsGenerated: increment(safeWords),
          updatedAt: serverTimestamp(),
        });
        setProfile((prev) =>
          prev
            ? {
                ...prev,
                totalGenerations: prev.totalGenerations + 1,
                totalWordsGenerated: prev.totalWordsGenerated + safeWords,
              }
            : prev,
        );
      } catch (err) {
        handleFirestoreError(err, OperationType.UPDATE, userPath);
      }

      const dateStr = getTodayDateString();
      const usageId = sanitizeId(`${uid}_${dateStr}`);
      const usageRef = doc(db, 'usageDaily', usageId);
      const usagePath = `usageDaily/${usageId}`;
      try {
        const snap = await getDoc(usageRef);
        if (snap.exists()) {
          await updateDoc(usageRef, {
            generationsCount: increment(1),
            wordsGenerated: increment(safeWords),
            updatedAt: serverTimestamp(),
          });
        } else {
          await setDoc(usageRef, {
            userId: uid,
            date: dateStr,
            generationsCount: 1,
            wordsGenerated: safeWords,
            updatedAt: serverTimestamp(),
          });
        }
      } catch (err) {
        handleFirestoreError(err, OperationType.WRITE, usagePath);
      }
    },
    [firebaseUser, profile],
  );

  return (
    <AuthContext.Provider
      value={{
        authReady,
        firebaseUser,
        profile,
        loadingProfile,
        isAdmin,
        theme,
        toggleTheme,
        setThemeMode,
        signInWithGoogle,
        signInWithEmail,
        registerWithEmail,
        sendResetPassword,
        resendVerification,
        refreshVerification,
        signOutUser,
        updatePreferences,
        recordGenerationUsage,
        refreshProfile,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used within an AuthProvider');
  }
  return ctx;
}
