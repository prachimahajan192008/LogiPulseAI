import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useState,
  type ReactNode,
} from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut,
  type User,
} from 'firebase/auth';
import { auth, googleProvider } from '../firebase';
import {
  ensureOperatorDocuments,
  updateOperatorRoleInFirestore,
  type OperatorProfile,
  type OperatorRole,
} from '../services/userWorkspaceService';
import type { ActivityEvent, AppSettings } from '../types/logistics';
import { DEFAULT_SETTINGS } from '../data/puneNetworkData';

interface AuthContextValue {
  user: User | null;
  profile: OperatorProfile | null;
  syncedSettings: AppSettings | null;
  persistedEvents: ActivityEvent[];
  authReady: boolean;
  signingIn: boolean;
  authError: string | null;
  signInWithGoogle: () => Promise<void>;
  signOutUser: () => Promise<void>;
  switchRole: (nextRole: OperatorRole) => Promise<void>;
  clearAuthError: () => void;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [profile, setProfile] = useState<OperatorProfile | null>(null);
  const [syncedSettings, setSyncedSettings] = useState<AppSettings | null>(null);
  const [persistedEvents, setPersistedEvents] = useState<ActivityEvent[]>([]);
  const [authReady, setAuthReady] = useState(false);
  const [signingIn, setSigningIn] = useState(false);
  const [authError, setAuthError] = useState<string | null>(null);

  useEffect(() => {
    let active = true;
    const unsubscribe = onAuthStateChanged(auth, async (firebaseUser) => {
      if (!active) return;

      if (!firebaseUser) {
        setUser(null);
        setProfile(null);
        setSyncedSettings(null);
        setPersistedEvents([]);
        setAuthReady(true);
        return;
      }

      setUser(firebaseUser);
      try {
        const hydrated = await ensureOperatorDocuments(firebaseUser);
        if (!active) return;
        setProfile(hydrated.profile);
        setSyncedSettings(hydrated.settings);
        setPersistedEvents(hydrated.persistedEvents);
      } catch (err) {
        console.error('Failed to sync operator workspace:', err);
        if (!active) return;
        // Keep session active with safe defaults while surfacing sync warning
        setProfile({
          uid: firebaseUser.uid,
          displayName:
            firebaseUser.displayName ||
            firebaseUser.email?.split('@')[0] ||
            'Operations Lead',
          photoURL: firebaseUser.photoURL || '',
          roleTitle: 'Operations Director',
          preferredHub: 'PNQ-CHK-01',
          email: firebaseUser.email || '',
        });
        setSyncedSettings(DEFAULT_SETTINGS);
      } finally {
        if (active) setAuthReady(true);
      }
    });

    return () => {
      active = false;
      unsubscribe();
    };
  }, []);

  const signInWithGoogle = useCallback(async () => {
    setSigningIn(true);
    setAuthError(null);
    try {
      await signInWithPopup(auth, googleProvider);
    } catch (err: unknown) {
      const code =
        typeof err === 'object' && err !== null && 'code' in err
          ? String((err as { code?: unknown }).code)
          : '';
      if (code === 'auth/popup-closed-by-user') {
        setAuthError('Sign-in popup was closed before completing authentication.');
      } else if (code === 'auth/popup-blocked') {
        setAuthError(
          'Your browser blocked the Google sign-in popup. Please allow popups for this site and try again.'
        );
      } else if (code === 'auth/unauthorized-domain') {
        setAuthError(
          'This domain is not yet authorized in Firebase Auth. Open the app from its hosted URL or add the domain in Firebase Console.'
        );
      } else {
        setAuthError('Unable to complete Google sign-in. Please try again.');
      }
    } finally {
      setSigningIn(false);
    }
  }, []);

  const signOutUser = useCallback(async () => {
    setAuthError(null);
    await signOut(auth);
  }, []);

  const switchRole = useCallback(
    async (nextRole: OperatorRole) => {
      if (!user) return;
      setProfile((prev) => (prev ? { ...prev, roleTitle: nextRole } : prev));
      await updateOperatorRoleInFirestore(user.uid, nextRole);
    },
    [user]
  );

  const clearAuthError = useCallback(() => setAuthError(null), []);

  return (
    <AuthContext.Provider
      value={{
        user,
        profile,
        syncedSettings,
        persistedEvents,
        authReady,
        signingIn,
        authError,
        signInWithGoogle,
        signOutUser,
        switchRole,
        clearAuthError,
      }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth() {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}
