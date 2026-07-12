'use client';

import { useEffect, useRef, useState } from 'react';
import { createBrowserClient } from '@/lib/db/supabase';
import {
  getBusinesses,
  getPosts,
  getIdeas,
  getMedia,
  businessRowToApp,
  postRowToApp,
  ideaRowToApp,
  mediaRowToApp,
} from '@/lib/db/queries';
import { useBusinessStore } from '@/lib/store/businessStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useIdeasStore } from '@/lib/store/ideasStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { useAppStore } from '@/lib/store/appStore';
import { useStudioStore } from '@/lib/store/studioStore';

export default function DataProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const [failed, setFailed] = useState(false);
  const hasRun = useRef(false);
  const activeBusinessId = useAppStore((s) => s.activeBusinessId);

  // Keep Studio in sync with the active business (unless editing a specific post).
  useEffect(() => {
    useStudioStore.getState().syncActiveBusiness(activeBusinessId);
  }, [activeBusinessId]);

  useEffect(() => {
    if (hasRun.current) return;
    hasRun.current = true;

    (async () => {
      try {
        const supabase = createBrowserClient();
        const {
          data: { user },
        } = await supabase.auth.getUser();

        if (!user) {
          setReady(true);
          return;
        }

        const [businessRows, postRows, ideaRows, mediaRows] = await Promise.all([
          getBusinesses(supabase),
          getPosts(supabase),
          getIdeas(supabase),
          getMedia(supabase).catch((err) => {
            console.error('Failed to load media (is migration 0002 applied?)', err);
            return [];
          }),
        ]);

        useBusinessStore.getState().hydrate(businessRows.map(businessRowToApp), user.id);
        usePostsStore.getState().hydrate(postRows.map(postRowToApp), user.id);
        useIdeasStore.getState().hydrate(ideaRows.map(ideaRowToApp), user.id);
        useMediaStore.getState().hydrate(mediaRows.map(mediaRowToApp), user.id);

        const active = useAppStore.getState().activeBusinessId;
        useStudioStore.getState().syncActiveBusiness(active);
      } catch (err) {
        console.error('Failed to hydrate workspace data', err);
        useAppStore.getState().showToast('Could not load your workspace data');
        setFailed(true);
      } finally {
        setReady(true);
      }
    })();
  }, []);

  if (!ready) {
    return (
      <div className="flex h-screen w-full items-center justify-center bg-[#faf9f7] text-[#6b6b6b]">
        <p className="text-sm font-medium tracking-wide">Loading your workspace…</p>
      </div>
    );
  }

  if (failed) {
    return (
      <div className="flex h-screen w-full flex-col items-center justify-center gap-3 bg-[#faf9f7] text-[#6b6b6b]">
        <p className="text-sm font-medium tracking-wide">Could not load your workspace.</p>
        <button
          type="button"
          onClick={() => window.location.reload()}
          className="rounded-lg bg-[var(--accent)] px-4 py-2 text-sm font-semibold text-white"
        >
          Retry
        </button>
      </div>
    );
  }

  return <>{children}</>;
}
