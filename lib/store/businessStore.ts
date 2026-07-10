import { create } from 'zustand';
import type { BizId, SeedBusiness } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertBusiness } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

export interface BusinessState {
  businesses: Record<BizId, SeedBusiness>;
  hydrated: boolean;
  userId: string | null;
  hydrate: (list: SeedBusiness[], userId: string) => void;
  updateBusiness: (id: BizId, patch: Partial<SeedBusiness>) => void;
  getBusiness: (id: BizId) => SeedBusiness | undefined;
}

export const useBusinessStore = create<BusinessState>((set, get) => ({
  businesses: {} as Record<BizId, SeedBusiness>,
  hydrated: false,
  userId: null,

  hydrate: (list, userId) =>
    set(() => ({
      businesses: list.reduce((acc, business) => {
        acc[business.id] = business;
        return acc;
      }, {} as Record<BizId, SeedBusiness>),
      hydrated: true,
      userId,
    })),

  updateBusiness: (id, patch) => {
    set((state) => ({
      businesses: {
        ...state.businesses,
        [id]: { ...state.businesses[id], ...patch },
      },
    }));

    const { userId, businesses } = get();
    if (!userId) return;
    const updated = businesses[id];
    if (!updated) return;

    upsertBusiness(createBrowserClient(), updated, userId).catch((err) => {
      console.error('Failed to save business changes', err);
      useAppStore.getState().showToast('Could not save changes');
    });
  },

  getBusiness: (id) => get().businesses[id],
}));
