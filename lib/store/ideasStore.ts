import { create } from 'zustand';
import type { SeedIdea } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertIdea, deleteIdea } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

type IdeasState = {
  ideas: SeedIdea[];
  hydrated: boolean;
  userId: string | null;
  hydrate: (ideas: SeedIdea[], userId: string) => void;
  addIdea: (idea: SeedIdea) => void;
  removeIdea: (id: string) => void;
  updateIdea: (id: string, patch: Partial<SeedIdea>) => void;
};

function reportSaveError(err: unknown) {
  console.error('Failed to save idea changes', err);
  useAppStore.getState().showToast('Could not save changes');
}

export const useIdeasStore = create<IdeasState>((set, get) => ({
  ideas: [],
  hydrated: false,
  userId: null,

  hydrate: (ideas, userId) => set(() => ({ ideas, hydrated: true, userId })),

  addIdea: (idea) => {
    const newIdea: SeedIdea = { ...idea, id: idea.id || crypto.randomUUID() };
    set((s) => ({ ideas: [newIdea, ...s.ideas] }));

    const { userId } = get();
    if (!userId) return;
    upsertIdea(createBrowserClient(), newIdea, userId).catch(reportSaveError);
  },

  removeIdea: (id) => {
    set((s) => ({ ideas: s.ideas.filter((i) => i.id !== id) }));

    const { userId } = get();
    if (!userId) return;
    deleteIdea(createBrowserClient(), id).catch(reportSaveError);
  },

  updateIdea: (id, patch) => {
    set((s) => ({
      ideas: s.ideas.map((i) => (i.id === id ? { ...i, ...patch } : i)),
    }));

    const { userId, ideas } = get();
    if (!userId) return;
    const merged = ideas.find((i) => i.id === id);
    if (!merged) return;
    upsertIdea(createBrowserClient(), merged, userId).catch(reportSaveError);
  },
}));
