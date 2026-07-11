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

export default function DataProvider({ children }: { children: React.ReactNode }) {
  const [ready, setReady] = useState(false);
  const hasRun = useRef(false);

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

        try {
          await fetch('/api/seed', { method: 'POST' });
        } catch (err) {
          console.error('Failed to seed demo data', err);
        }

        const [businessRows, postRows, ideaRows, mediaRows] = await Promise.all([
          getBusinesses(supabase),
          getPosts(supabase),
          getIdeas(supabase),
          getMedia(supabase).catch((err) => {
            // The media table ships in migration 0002 — tolerate its absence so
            // the rest of the workspace still loads on an un-migrated DB.
            console.error('Failed to load media (is migration 0002 applied?)', err);
            return [];
          }),
        ]);

        useBusinessStore.getState().hydrate(businessRows.map(businessRowToApp), user.id);
        usePostsStore.getState().hydrate(postRows.map(postRowToApp), user.id);
        useIdeasStore.getState().hydrate(ideaRows.map(ideaRowToApp), user.id);
        useMediaStore.getState().hydrate(mediaRows.map(mediaRowToApp), user.id);
      } catch (err) {
        console.error('Failed to hydrate workspace data', err);
        useAppStore.getState().showToast('Could not load your workspace data');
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

  return <>{children}</>;
}
