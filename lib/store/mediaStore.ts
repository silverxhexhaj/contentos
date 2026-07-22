import { create } from 'zustand';
import type { SeedMedia } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertMedia, deleteMedia } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

type MediaState = {
  media: SeedMedia[];
  hydrated: boolean;
  userId: string | null;
  saving: boolean;
  hydrate: (media: SeedMedia[], userId: string) => void;
  addMedia: (media: SeedMedia, extra?: { mime?: string; sizeBytes?: number }) => Promise<void>;
  /** Prepend to local state only — no DB write. For media the server already persisted. */
  addLocal: (media: SeedMedia) => void;
  updateMedia: (id: string, patch: Partial<SeedMedia>) => Promise<void>;
  removeMedia: (id: string) => Promise<void>;
};

function reportSaveError(err: unknown) {
  console.error('Failed to save media changes', err);
  useAppStore.getState().showToast('Could not save media changes');
}

export const useMediaStore = create<MediaState>((set, get) => ({
  media: [],
  hydrated: false,
  userId: null,
  saving: false,

  hydrate: (media, userId) => set(() => ({ media, hydrated: true, userId })),

  addMedia: async (media, extra) => {
    const previous = get().media;
    set((s) => ({ media: [media, ...s.media], saving: true }));

    const { userId } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    try {
      await upsertMedia(createBrowserClient(), media, userId, extra);
      set({ saving: false });
    } catch (err) {
      set({ media: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  addLocal: (media) => {
    set((s) => ({ media: [media, ...s.media] }));
  },

  updateMedia: async (id, patch) => {
    const previous = get().media;
    set((s) => ({
      media: s.media.map((m) => (m.id === id ? { ...m, ...patch } : m)),
      saving: true,
    }));

    const { userId, media } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    const merged = media.find((m) => m.id === id);
    if (!merged) {
      set({ saving: false });
      return;
    }
    try {
      await upsertMedia(createBrowserClient(), merged, userId);
      set({ saving: false });
    } catch (err) {
      set({ media: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  removeMedia: async (id) => {
    const target = get().media.find((m) => m.id === id);
    const previous = get().media;
    set((s) => ({ media: s.media.filter((m) => m.id !== id), saving: true }));

    const { userId } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    const client = createBrowserClient();
    try {
      await deleteMedia(client, id);
      if (target?.storagePath) {
        await client.storage.from('media').remove([target.storagePath]);
      }
      set({ saving: false });
    } catch (err) {
      set({ media: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },
}));
