import { create } from 'zustand';
import type { SeedPost } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertPost, deletePost } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

type PostsState = {
  posts: SeedPost[];
  hydrated: boolean;
  userId: string | null;
  saving: boolean;
  hydrate: (posts: SeedPost[], userId: string) => void;
  addPost: (post: SeedPost) => Promise<void>;
  updatePost: (id: string, patch: Partial<SeedPost>) => Promise<void>;
  removePost: (id: string) => Promise<void>;
  duplicatePost: (id: string) => Promise<void>;
};

function reportSaveError(err: unknown) {
  console.error('Failed to save post changes', err);
  useAppStore.getState().showToast('Could not save changes');
}

export const usePostsStore = create<PostsState>((set, get) => ({
  posts: [],
  hydrated: false,
  userId: null,
  saving: false,

  hydrate: (posts, userId) => set(() => ({ posts, hydrated: true, userId })),

  addPost: async (post) => {
    const newPost: SeedPost = { ...post, id: post.id || crypto.randomUUID() };
    const previous = get().posts;
    set((s) => ({ posts: [newPost, ...s.posts], saving: true }));

    const { userId } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    try {
      await upsertPost(createBrowserClient(), newPost, userId);
      set({ saving: false });
    } catch (err) {
      set({ posts: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  updatePost: async (id, patch) => {
    const previous = get().posts;
    set((s) => ({
      posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
      saving: true,
    }));

    const { userId, posts } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    const merged = posts.find((p) => p.id === id);
    if (!merged) {
      set({ saving: false });
      return;
    }
    try {
      await upsertPost(createBrowserClient(), merged, userId);
      set({ saving: false });
    } catch (err) {
      set({ posts: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  removePost: async (id) => {
    const previous = get().posts;
    set((s) => ({ posts: s.posts.filter((p) => p.id !== id), saving: true }));

    const { userId } = get();
    if (!userId) {
      set({ saving: false });
      return;
    }
    try {
      await deletePost(createBrowserClient(), id);
      set({ saving: false });
    } catch (err) {
      set({ posts: previous, saving: false });
      reportSaveError(err);
      throw err;
    }
  },

  duplicatePost: async (id) => {
    const original = get().posts.find((p) => p.id === id);
    if (!original) return;
    const copy: SeedPost = {
      ...original,
      id: crypto.randomUUID(),
      status: 'draft',
    };
    await get().addPost(copy);
  },
}));
