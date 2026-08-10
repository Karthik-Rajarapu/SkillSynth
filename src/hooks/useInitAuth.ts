import { useEffect } from 'react';
import { onAuthStateChanged, type User as FirebaseUser } from 'firebase/auth';
import { auth, db, doc, getDoc, setDoc } from '../firebase';
import { useAuthStore } from '../store/useAuthStore';

// Event-driven side effect fired once per sign-in, not persistent state —
// deliberately kept out of the store (see useAuthStore.ts).
async function handleDailyLogin(currentUser: FirebaseUser) {
  try {
    const today = new Date();
    const todayDate = today.toLocaleDateString('en-CA'); // Local YYYY-MM-DD
    const yesterday = new Date(today);
    yesterday.setDate(yesterday.getDate() - 1);
    const yesterdayDate = yesterday.toLocaleDateString('en-CA');

    const userRef = doc(db, "users", currentUser.uid);
    const snap = await getDoc(userRef);

    if (snap.exists()) {
      const data = snap.data().gamificationStats || {};
      const lastLoginDate = data.lastLoginDate;

      if (lastLoginDate !== todayDate) {
        let nextStreak = data.currentStreak || 0;
        if (lastLoginDate === yesterdayDate) {
          nextStreak += 1;
        } else {
          nextStreak = 1;
        }

        await setDoc(userRef, {
          gamificationStats: {
            currentStreak: nextStreak,
            longestStreak: Math.max(nextStreak, data.longestStreak || 0),
            lastLoginDate: todayDate,
            totalCompleted: data.totalCompleted || 0,
            badges: data.badges || []
          }
        }, { merge: true });
      }
    } else {
      await setDoc(userRef, {
        gamificationStats: {
          currentStreak: 1,
          longestStreak: 1,
          lastLoginDate: todayDate,
          totalCompleted: 0,
          badges: []
        }
      }, { merge: true });
    }
  } catch (err) {
    console.error("Failed to update daily login streak:", err);
  }
}

// Dedicated auth initialization hook: owns the single onAuthStateChanged
// subscription for the candidate-facing app and mirrors it into
// useAuthStore. Call once, near the top of MainApp. Kept separate from the
// store itself so the store stays a plain state container (see
// useAuthStore.ts for the reasoning).
export function useInitAuth() {
  const setUser = useAuthStore((state) => state.setUser);
  const setAuthLoading = useAuthStore((state) => state.setAuthLoading);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, (currentUser) => {
      setUser(currentUser);
      setAuthLoading(false);
      if (currentUser) {
        handleDailyLogin(currentUser);
      }
    });
    return () => unsubscribe();
  }, [setUser, setAuthLoading]);
}
