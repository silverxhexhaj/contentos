'use client';

import { useEffect, useRef, useState } from 'react';
import { createBrowserClient } from '@/lib/db/supabase';
import {
  getBusinesses,
  getPosts,
  getIdeas,
  businessRowToApp,
  postRowToApp,
  ideaRowToApp,
} from '@/lib/db/queries';
import { useBusinessStore } from '@/lib/store/businessStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useIdeasStore } from '@/lib/store/ideasStore';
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

        const [businessRows, postRows, ideaRows] = await Promise.all([
          getBusinesses(supabase),
          getPosts(supabase),
          getIdeas(supabase),
        ]);

        useBusinessStore.getState().hydrate(businessRows.map(businessRowToApp), user.id);
        usePostsStore.getState().hydrate(postRows.map(postRowToApp), user.id);
        useIdeasStore.getState().hydrate(ideaRows.map(ideaRowToApp), user.id);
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
