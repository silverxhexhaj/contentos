import { create } from 'zustand';
import type { SeedMedia } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertMedia, deleteMedia } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

/**
 * User-uploaded media assets (the DB-backed layer). The Media page renders
 * these alongside the static SEED.media demo placeholders. Uploads persist to
 * the `media` table + Storage bucket via the query helpers.
 */
type MediaState = {
  media: SeedMedia[];
  hydrated: boolean;
  userId: string | null;
  hydrate: (media: SeedMedia[], userId: string) => void;
  addMedia: (media: SeedMedia, extra?: { mime?: string; sizeBytes?: number }) => void;
  updateMedia: (id: string, patch: Partial<SeedMedia>) => void;
  removeMedia: (id: string) => void;
};

function reportSaveError(err: unknown) {
  console.error('Failed to save media changes', err);
  useAppStore.getState().showToast('Could not save media changes');
}

export const useMediaStore = create<MediaState>((set, get) => ({
  media: [],
  hydrated: false,
  userId: null,

  hydrate: (media, userId) => set(() => ({ media, hydrated: true, userId })),

  addMedia: (media, extra) => {
    set((s) => ({ media: [media, ...s.media] }));

    const { userId } = get();
    if (!userId) return;
    upsertMedia(createBrowserClient(), media, userId, extra).catch(reportSaveError);
  },

  updateMedia: (id, patch) => {
    set((s) => ({
      media: s.media.map((m) => (m.id === id ? { ...m, ...patch } : m)),
    }));

    const { userId, media } = get();
    if (!userId) return;
    const merged = media.find((m) => m.id === id);
    if (!merged) return;
    upsertMedia(createBrowserClient(), merged, userId).catch(reportSaveError);
  },

  removeMedia: (id) => {
    const target = get().media.find((m) => m.id === id);
    set((s) => ({ media: s.media.filter((m) => m.id !== id) }));

    const { userId } = get();
    if (!userId) return;
    const client = createBrowserClient();
    deleteMedia(client, id).catch(reportSaveError);
    if (target?.storagePath) {
      client.storage.from('media').remove([target.storagePath]).catch(reportSaveError);
    }
  },
}));
