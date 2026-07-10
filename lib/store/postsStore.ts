import { create } from 'zustand';
import type { SeedPost } from '@/lib/seed/types';
import { createBrowserClient } from '@/lib/db/supabase';
import { upsertPost, deletePost } from '@/lib/db/queries';
import { useAppStore } from '@/lib/store/appStore';

type PostsState = {
  posts: SeedPost[];
  hydrated: boolean;
  userId: string | null;
  hydrate: (posts: SeedPost[], userId: string) => void;
  addPost: (post: SeedPost) => void;
  updatePost: (id: string, patch: Partial<SeedPost>) => void;
  removePost: (id: string) => void;
  duplicatePost: (id: string) => void;
};

function reportSaveError(err: unknown) {
  console.error('Failed to save post changes', err);
  useAppStore.getState().showToast('Could not save changes');
}

export const usePostsStore = create<PostsState>((set, get) => ({
  posts: [],
  hydrated: false,
  userId: null,

  hydrate: (posts, userId) => set(() => ({ posts, hydrated: true, userId })),

  addPost: (post) => {
    const newPost: SeedPost = { ...post, id: crypto.randomUUID() };
    set((s) => ({ posts: [newPost, ...s.posts] }));

    const { userId } = get();
    if (!userId) return;
    upsertPost(createBrowserClient(), newPost, userId).catch(reportSaveError);
  },

  updatePost: (id, patch) => {
    set((s) => ({
      posts: s.posts.map((p) => (p.id === id ? { ...p, ...patch } : p)),
    }));

    const { userId, posts } = get();
    if (!userId) return;
    const merged = posts.find((p) => p.id === id);
    if (!merged) return;
    upsertPost(createBrowserClient(), merged, userId).catch(reportSaveError);
  },

  removePost: (id) => {
    set((s) => ({ posts: s.posts.filter((p) => p.id !== id) }));

    const { userId } = get();
    if (!userId) return;
    deletePost(createBrowserClient(), id).catch(reportSaveError);
  },

  duplicatePost: (id) => {
    const original = get().posts.find((p) => p.id === id);
    if (!original) return;
    const copy: SeedPost = {
      ...original,
      id: crypto.randomUUID(),
      status: 'draft',
    };
    set((s) => ({ posts: [copy, ...s.posts] }));

    const { userId } = get();
    if (!userId) return;
    upsertPost(createBrowserClient(), copy, userId).catch(reportSaveError);
  },
}));
