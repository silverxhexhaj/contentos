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
  hydrate: (list: SeedBusiness[], userId: string) => void;
  addBusiness: (input: NewBusinessInput) => BizId;
  updateBusiness: (id: BizId, patch: Partial<SeedBusiness>) => void;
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

  hydrate: (list, userId) =>
    set(() => ({
      businesses: list.reduce((acc, business) => {
        acc[business.id] = business;
        return acc;
      }, {} as Record<BizId, SeedBusiness>),
      hydrated: true,
      userId,
    })),

  addBusiness: (input) => {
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

    set((state) => ({ businesses: { ...state.businesses, [id]: business } }));

    if (userId) {
      upsertBusiness(createBrowserClient(), business, userId).catch((err) => {
        console.error('Failed to save new business', err);
        useAppStore.getState().showToast('Could not save the new business');
      });
    }

    return id;
  },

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

/** Seed workspace order for stable display; user-created businesses follow. */
const WORKSPACE_SEED_ORDER: BizId[] = ['personal', 'vento', 'limited', 'amvisa'];

/**
 * DB-backed business list in stable display order (seeded first, then
 * user-created). Use this instead of the static `BUSINESSES` constant so
 * new businesses appear everywhere (sidebar, topbar, studio, settings).
 */
export function orderedBusinessIds(businesses: Record<BizId, SeedBusiness>): BizId[] {
  const ids = Object.keys(businesses);
  return [
    ...WORKSPACE_SEED_ORDER.filter((id) => ids.includes(id)),
    ...ids.filter((id) => !WORKSPACE_SEED_ORDER.includes(id)).sort(),
  ];
}
