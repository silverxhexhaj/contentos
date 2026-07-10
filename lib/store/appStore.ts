import { create } from 'zustand';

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

export const useAppStore = create<AppState>((set, get) => ({
  workspace: 'vento',
  lastBiz: 'vento',
  scope: 'current',
  theme: 'light',
  toast: '',
  setWorkspace: (id) => set({ workspace: id, lastBiz: id, scope: 'current' }),
  setScope: (s) => set({ scope: s }),
  toggleTheme: () => {
    const next: Theme = get().theme === 'light' ? 'dark' : 'light';
    if (typeof document !== 'undefined') {
      document.documentElement.dataset.theme = next;
      document.documentElement.classList.toggle('dark', next === 'dark');
    }
    set({ theme: next });
  },
  showToast: (msg) => {
    if (toastTimer) clearTimeout(toastTimer);
    set({ toast: msg });
    toastTimer = setTimeout(() => {
      set({ toast: '' });
    }, 2400);
  },
}));
