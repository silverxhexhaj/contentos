import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';

export type Business = {
  id: string;
  name: string;
  short: string;
  color: string;
  caption: string;
};

export const BUSINESSES: Business[] = [
  { id: 'personal', name: 'Silver Xhexhaj', short: 'SX', color: '#3f4a54', caption: 'Personal' },
  { id: 'vento', name: 'Vento Caffè', short: 'V', color: '#7c5c3e', caption: 'Coffee subscription' },
  { id: 'limited', name: 'LimitedLabs', short: 'L', color: '#101013', caption: 'AI agency' },
  { id: 'amvisa', name: 'Amvisa', short: 'A', color: '#b45309', caption: 'Home e-commerce' },
];

export type Scope = 'current' | 'all';
export type Theme = 'light' | 'dark';

type AppState = {
  workspace: string;
  lastBiz: string;
  scope: Scope;
  theme: Theme;
  toast: string;
  setWorkspace: (id: string) => void;
  setScope: (s: Scope) => void;
  toggleTheme: () => void;
  showToast: (msg: string) => void;
};

let toastTimer: ReturnType<typeof setTimeout> | null = null;

/** Reflect the current theme onto <html> (data-theme + `.dark`). */
function applyTheme(theme: Theme) {
  if (typeof document === 'undefined') return;
  document.documentElement.dataset.theme = theme;
  document.documentElement.classList.toggle('dark', theme === 'dark');
}

export const useAppStore = create<AppState>()(
  persist(
    (set, get) => ({
      workspace: 'vento',
      lastBiz: 'vento',
      scope: 'current',
      theme: 'light',
      toast: '',
      setWorkspace: (id) => set({ workspace: id, lastBiz: id, scope: 'current' }),
      setScope: (s) => set({ scope: s }),
      toggleTheme: () => {
        const next: Theme = get().theme === 'light' ? 'dark' : 'light';
        applyTheme(next);
        set({ theme: next });
      },
      showToast: (msg) => {
        if (toastTimer) clearTimeout(toastTimer);
        set({ toast: msg });
        toastTimer = setTimeout(() => {
          set({ toast: '' });
        }, 2400);
      },
    }),
    {
      name: 'contentos-app',
      storage: createJSONStorage(() => localStorage),
      // Only persist user-selected preferences; `toast` is ephemeral UI state.
      partialize: (s) => ({
        workspace: s.workspace,
        lastBiz: s.lastBiz,
        scope: s.scope,
        theme: s.theme,
      }),
      // Re-apply the restored theme to <html> once the persisted value loads.
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme);
      },
    }
  )
);
