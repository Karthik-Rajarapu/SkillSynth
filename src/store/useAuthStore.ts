import { create } from 'zustand';
import type { User as FirebaseUser } from 'firebase/auth';
import { auth, googleProvider, signInWithPopup, signOut } from '../firebase';

interface AuthState {
  user: FirebaseUser | null;
  authLoading: boolean;
  authError: string | null;
  setUser: (user: FirebaseUser | null) => void;
  setAuthLoading: (authLoading: boolean) => void;
  setAuthError: (authError: string | null) => void;
  login: () => void;
  logout: () => void;
}

// Candidate-facing auth store only. Firebase Auth remains the source of
// truth — this holds no persisted copy, it's just a shared mirror of the
// onAuthStateChanged callback (wired up by useInitAuth). TpoDashboard has
// its own separate, unrelated auth identity and does not use this store.
export const useAuthStore = create<AuthState>()((set, get) => ({
  user: null,
  authLoading: true,
  authError: null,
  setUser: (user) => set({ user }),
  setAuthLoading: (authLoading) => set({ authLoading }),
  setAuthError: (authError) => set({ authError }),
  login: () => {
    signInWithPopup(auth, googleProvider).catch((error: any) => {
      if (error.code === 'auth/unauthorized-domain') {
        get().setAuthError('auth/unauthorized-domain');
      } else if (error.code === 'auth/popup-closed-by-user' || error.code === 'auth/cancelled-popup-request') {
        console.log('Popup blocked or closed, falling back to redirect...');
        import('firebase/auth').then(({ signInWithRedirect }) => {
          signInWithRedirect(auth, googleProvider).catch((error2: any) => {
            if (error2.code === 'auth/unauthorized-domain') {
              get().setAuthError('auth/unauthorized-domain');
            } else {
              console.warn("Auth redirection skipped: ", error2);
            }
          });
        }).catch(err => {
          console.error("Failed to load firebase/auth", err);
        });
      } else {
        console.warn("Auth popup closed: ", error);
        get().setAuthError(error.code || error.message || 'unknown');
      }
    });
  },
  logout: () => {
    signOut(auth).catch(console.error);
  },
}));
