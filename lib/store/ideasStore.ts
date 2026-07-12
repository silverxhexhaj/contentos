import { create } from 'zustand';
import type { SeedIdea } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertIdea, deleteIdea } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

type IdeasState = {
  ideas: SeedIdea[];
  hydrated: boolean;
  userId: string | null;
  saving: boolean;
  hydrate: (ideas: SeedIdea[], userId: string) => void;
  addIdea: (idea: SeedIdea) => Promise<void>;
  removeIdea: (id: string) => Promise<void>;
  updateIdea: (id: string, patch: Partial<SeedIdea>) => Promise<void>;
};

function reportSaveError(err: unknown) {
  console.error('Failed to save idea changes', err);
  useAppStore.getState().showToast('Could not save changes');
}

export const useIdeasStore = create<IdeasState>((set, get) => ({
  ideas: [],
  hydrated: false,
  userId: null,
  saving: false,

  hydrate: (ideas, userId) => set(() => ({ ideas, hydrated: true, userId })),

  addIdea: async (idea) => {
    const newIdea: SeedIdea = { ...idea, id: idea.id || crypto.randomUUID() };
    const previous = get().ideas;
    set((s) => ({ ideas: [newIdea, ...s.ideas], saving: true }));

    const { userId } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    try {
      await upsertIdea(createBrowserClient(), newIdea, userId);
      set({ saving: false });
    } catch (err) {
      set({ ideas: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  removeIdea: async (id) => {
    const previous = get().ideas;
    set((s) => ({ ideas: s.ideas.filter((i) => i.id !== id), saving: true }));

    const { userId } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    try {
      await deleteIdea(createBrowserClient(), id);
      set({ saving: false });
    } catch (err) {
      set({ ideas: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  updateIdea: async (id, patch) => {
    const previous = get().ideas;
    set((s) => ({
      ideas: s.ideas.map((i) => (i.id === id ? { ...i, ...patch } : i)),
      saving: true,
    }));

    const { userId, ideas } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    const merged = ideas.find((i) => i.id === id);
    if (!merged) {
      set({ saving: false });
      return;
    }
    try {
      await upsertIdea(createBrowserClient(), merged, userId);
      set({ saving: false });
    } catch (err) {
      set({ ideas: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },
}));
