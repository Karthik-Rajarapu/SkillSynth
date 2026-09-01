import { create } from 'zustand';
import { persist, type PersistStorage, type StorageValue } from 'zustand/middleware';

export type Theme = 'light' | 'dark';

interface ThemeState {
  theme: Theme;
  setTheme: (theme: Theme) => void;
  toggleTheme: () => void;
}

const THEME_STORAGE_KEY = 'theme';

function getSystemPreference(): Theme {
  if (typeof window === 'undefined') return 'light';
  return window.matchMedia('(prefers-color-scheme: dark)').matches ? 'dark' : 'light';
}

// Custom storage adapter: keeps the pre-migration localStorage format
// (a raw 'light' | 'dark' string under the 'theme' key) instead of
// zustand's default JSON-wrapped blob, so existing users' saved
// preference keeps working after this migration.
const themeStorage: PersistStorage<ThemeState> = {
  getItem: (name): StorageValue<ThemeState> | null => {
    try {
      const saved = localStorage.getItem(name);
      if (saved === 'dark' || saved === 'light') {
        return { state: { theme: saved } as ThemeState, version: 0 };
      }
    } catch (e) {
      // Ignored
    }
    // No valid saved preference yet: fall back to system preference and
    // persist it immediately, mirroring the pre-migration behavior where
    // the mount-time effect wrote the resolved theme on first render.
    const fallback = getSystemPreference();
    try {
      localStorage.setItem(name, fallback);
    } catch (e) {
      // Ignored
    }
    return { state: { theme: fallback } as ThemeState, version: 0 };
  },
  setItem: (name, value) => {
    try {
      localStorage.setItem(name, value.state.theme);
    } catch (e) {
      // Ignored
    }
  },
  removeItem: (name) => {
    try {
      localStorage.removeItem(name);
    } catch (e) {
      // Ignored
    }
  },
};

export const useThemeStore = create<ThemeState>()(
  persist(
    (set) => ({
      theme: getSystemPreference(),
      setTheme: (theme) => set({ theme }),
      toggleTheme: () =>
        set((state) => ({ theme: state.theme === 'light' ? 'dark' : 'light' })),
    }),
    {
      name: THEME_STORAGE_KEY,
      storage: themeStorage,
    }
  )
);
