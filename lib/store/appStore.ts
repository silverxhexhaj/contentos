import { create } from 'zustand';
import { persist, createJSONStorage } from 'zustand/middleware';
import type { BizId, SeedBusiness } from '@/lib/seed/types';
import { resolveBusinessId } from '@/lib/store/tenancy';

export type Theme = 'light' | 'dark';

type AppState = {
  /** Validated active business slug — null until hydration or when user has none. */
  activeBusinessId: BizId | null;
  /** Raw preference from localStorage before businesses hydrate. */
  preferredBusinessId: string | null;
  theme: Theme;
  toast: string;
  setActiveBusiness: (id: string) => void;
  /**
   * After businesses hydrate, validate preferredBusinessId and set
   * activeBusinessId. Call whenever the business catalog changes.
   */
  syncBusinessCatalog: (businesses: Record<string, SeedBusiness>) => void;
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
      activeBusinessId: null,
      preferredBusinessId: null,
      theme: 'light',
      toast: '',
      setActiveBusiness: (id) =>
        set({ activeBusinessId: id, preferredBusinessId: id }),
      syncBusinessCatalog: (businesses) => {
        const preferred = get().preferredBusinessId ?? get().activeBusinessId;
        const resolved = resolveBusinessId(preferred, businesses);
        set({
          activeBusinessId: resolved,
          preferredBusinessId: resolved,
        });
      },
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
      partialize: (s) => ({
        preferredBusinessId: s.preferredBusinessId ?? s.activeBusinessId,
        theme: s.theme,
      }),
      // Migrate old persisted shape (workspace / lastBiz / scope).
      merge: (persisted, current) => {
        const p = (persisted ?? {}) as Record<string, unknown>;
        const preferred =
          (typeof p.preferredBusinessId === 'string' && p.preferredBusinessId) ||
          (typeof p.workspace === 'string' && p.workspace !== 'all' ? p.workspace : null) ||
          (typeof p.lastBiz === 'string' ? p.lastBiz : null) ||
          current.preferredBusinessId;
        return {
          ...current,
          ...p,
          preferredBusinessId: preferred,
          activeBusinessId: current.activeBusinessId,
          // Drop legacy fields if present on the merged object.
          workspace: undefined,
          lastBiz: undefined,
          scope: undefined,
        } as AppState;
      },
      onRehydrateStorage: () => (state) => {
        if (state) applyTheme(state.theme);
      },
    }
  )
);

/** @deprecated Use useAppStore / businessStore — kept briefly for any stragglers. */
export const BUSINESSES: never[] = [];
