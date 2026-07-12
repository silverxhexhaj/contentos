import { create } from 'zustand';
import type { BizId, SeedBusiness } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertBusiness } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

export interface NewBusinessInput {
  name: string;
  industry: string;
  site?: string;
  handle?: string;
  summary?: string;
  mission?: string;
}

export interface BusinessState {
  businesses: Record<BizId, SeedBusiness>;
  hydrated: boolean;
  userId: string | null;
  saving: boolean;
  hydrate: (list: SeedBusiness[], userId: string) => void;
  addBusiness: (input: NewBusinessInput) => Promise<BizId>;
  updateBusiness: (id: BizId, patch: Partial<SeedBusiness>) => Promise<void>;
  getBusiness: (id: BizId) => SeedBusiness | undefined;
}

/** Brand colors assigned round-robin to new businesses. */
const NEW_BIZ_COLORS = ['#0b7e85', '#7c5cbf', '#3b6ea5', '#8a2d4b', '#4a7c59', '#b3541e'];

function slugify(name: string): string {
  return (
    name
      .toLowerCase()
      .normalize('NFD')
      .replace(/[̀-ͯ]/g, '')
      .replace(/[^a-z0-9]+/g, '-')
      .replace(/^-+|-+$/g, '') || 'business'
  );
}

function shortCode(name: string): string {
  const words = name.trim().split(/\s+/).filter(Boolean);
  if (words.length >= 2) return (words[0][0] + words[1][0]).toUpperCase();
  return name.slice(0, 1).toUpperCase();
}

export const useBusinessStore = create<BusinessState>((set, get) => ({
  businesses: {} as Record<BizId, SeedBusiness>,
  hydrated: false,
  userId: null,
  saving: false,

  hydrate: (list, userId) => {
    const businesses = list.reduce((acc, business) => {
      acc[business.id] = business;
      return acc;
    }, {} as Record<BizId, SeedBusiness>);
    set({ businesses, hydrated: true, userId });
    useAppStore.getState().syncBusinessCatalog(businesses);
  },

  addBusiness: async (input) => {
    const { businesses, userId } = get();

    const base = slugify(input.name);
    let id: BizId = base;
    for (let n = 2; businesses[id]; n++) id = `${base}-${n}`;

    const business: SeedBusiness = {
      id,
      name: input.name.trim(),
      short: shortCode(input.name),
      color: NEW_BIZ_COLORS[Object.keys(businesses).length % NEW_BIZ_COLORS.length],
      industry: input.industry.trim(),
      site: input.site?.trim() ?? '',
      handle: input.handle?.trim() ?? '',
      caption: input.industry.trim(),
      followers: '0',
      summary: input.summary?.trim() ?? '',
      mission: input.mission?.trim() ?? '',
      style: '',
      colors: [],
      font: '',
      tones: [],
      aud: [],
      kw: [],
      avoid: [],
      ctas: [],
      tagGroups: [],
      prompts: [],
      pillars: [],
      offers: [],
      accounts: [],
      examples: [],
    };

    const previous = get().businesses;
    set((state) => ({
      businesses: { ...state.businesses, [id]: business },
      saving: true,
    }));
    useAppStore.getState().setActiveBusiness(id);
    useAppStore.getState().syncBusinessCatalog({ ...previous, [id]: business });

    if (!userId) {
      set({ saving: false });
      return id;
    }

    try {
      await upsertBusiness(createBrowserClient(), business, userId);
      set({ saving: false });
    } catch (err) {
      console.error('Failed to save new business', err);
      set({ businesses: previous, saving: false });
      useAppStore.getState().syncBusinessCatalog(previous);
      useAppStore.getState().showToast('Could not save the new business');
      throw err;
    }

    return id;
  },

  updateBusiness: async (id, patch) => {
    const previous = get().businesses;
    const current = previous[id];
    if (!current) return;

    const updated = { ...current, ...patch };
    set((state) => ({
      businesses: { ...state.businesses, [id]: updated },
      saving: true,
    }));

    const { userId, businesses } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }

    try {
      await upsertBusiness(createBrowserClient(), businesses[id], userId);
      set({ saving: false });
    } catch (err) {
      console.error('Failed to save business changes', err);
      set({ businesses: previous, saving: false });
      useAppStore.getState().showToast('Could not save changes');
      throw err;
    }
  },

  getBusiness: (id) => get().businesses[id],
}));

/**
 * Stable display order: creation order is preserved by Object.keys insertion
 * order from hydrate; sort alphabetically for consistency when needed.
 */
export function orderedBusinessIds(businesses: Record<BizId, SeedBusiness>): BizId[] {
  return Object.keys(businesses).sort((a, b) => {
    const an = businesses[a]?.name ?? a;
    const bn = businesses[b]?.name ?? b;
    return an.localeCompare(bn);
  });
}
