'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useIdeasStore } from '@/lib/store/ideasStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useStudioStore, type StudioState } from '@/lib/store/studioStore';
import { useActiveBusinessId, useScopedPosts } from '@/lib/store/tenancy';
import { decoratePost } from '@/lib/posts/decorate';
import {
  addDays,
  dateFromKey,
  dateKeyFromDate,
  formatDateLabel,
  startOfWeekMonday,
} from '@/lib/posts/dates';
import { Card } from '@/components/ui';
import PromptBar from '@/components/home/PromptBar';
import QuickFormats from '@/components/home/QuickFormats';
import TodayCard from '@/components/home/TodayCard';
import SideCard from '@/components/home/SideCard';

const WEEK_DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

function greetingForNow(): string {
  const h = new Date().getHours();
  if (h < 12) return 'Good morning';
  if (h < 18) return 'Good afternoon';
  return 'Good evening';
}

export default function HomePage() {
  const router = useRouter();
  const activeBusinessId = useActiveBusinessId();
  const posts = useScopedPosts();
  const ideas = useIdeasStore((s) => s.ideas);
  const scopedIdeas = useMemo(
    () => (activeBusinessId ? ideas.filter((i) => i.biz === activeBusinessId) : []),
    [ideas, activeBusinessId]
  );
  const wsBiz = useBusinessStore((s) =>
    activeBusinessId ? s.businesses[activeBusinessId] : undefined
  );
  const loadStudio = useStudioStore((s) => s.loadStudio);

  const today = new Date();
  const todayKey = dateKeyFromDate(today);
  const weekStart = startOfWeekMonday(today);
  const weekEndKey = dateKeyFromDate(addDays(weekStart, 6));
  const weekStartKey = dateKeyFromDate(weekStart);
  const todayAccentIndex = (() => {
    const dow = today.getDay();
    return dow === 0 ? 6 : dow - 1;
  })();

  const todayPosts = useMemo(
    () =>
      posts
        .filter((p) => dateKeyFromDate(dateFromKey(p.day)) === todayKey)
        .sort((a, b) => (a.time < b.time ? -1 : 1))
        .map(decoratePost),
    [posts, todayKey]
  );

  const weekPosts = useMemo(
    () =>
      posts.filter((p) => {
        const key = dateKeyFromDate(dateFromKey(p.day));
        return key >= weekStartKey && key <= weekEndKey;
      }),
    [posts, weekStartKey, weekEndKey]
  );

  const weekBarHeights = useMemo(() => {
    const counts = Array.from({ length: 7 }, () => 0);
    for (const p of weekPosts) {
      const d = dateFromKey(p.day);
      const dow = d.getDay();
      const idx = dow === 0 ? 6 : dow - 1;
      counts[idx] += 1;
    }
    const max = Math.max(1, ...counts);
    return counts.map((c) => Math.max(8, Math.round((c / max) * 100)));
  }, [weekPosts]);

  const topIdeas = useMemo(
    () => [...scopedIdeas].sort((a, b) => b.score - a.score).slice(0, 3),
    [scopedIdeas]
  );

  const recentPosts = useMemo(
    () =>
      [...posts]
        .filter((p) => p.caption || p.hook)
        .sort((a, b) => b.day - a.day)
        .slice(0, 3),
    [posts]
  );

  const wsBizName = wsBiz?.name ?? 'your business';
  const homeContext = `${formatDateLabel(todayKey)} · ${todayPosts.length}${
    todayPosts.length === 1 ? ' post' : ' posts'
  } going out today for ${wsBizName}`;

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      <div className="flex items-end justify-between">
        <div>
          <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.015em', color: 'var(--ink)' }}>
            {greetingForNow()}
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>{homeContext}</div>
        </div>
        <button
          type="button"
          onClick={() => router.push('/calendar')}
          className="cursor-pointer bg-transparent border-none"
          style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}
        >
          View calendar →
        </button>
      </div>

      <PromptBar />
      <QuickFormats />

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 300px', gap: 14 }}>
        <TodayCard posts={todayPosts} />
        <div className="flex flex-col gap-[14px]">
          <Card style={{ borderRadius: 18 }}>
            <div className="flex items-baseline justify-between">
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>This week</span>
              <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{weekPosts.length} posts</span>
            </div>
            <div className="flex items-end gap-1.5" style={{ height: 52, marginTop: 12 }}>
              {weekBarHeights.map((h, i) => (
                <div
                  key={i}
                  title={WEEK_DAY_LABELS[i]}
                  style={{
                    flex: 1,
                    height: `${h}%`,
                    background: i === todayAccentIndex ? 'var(--accent)' : 'var(--border)',
                    borderRadius: 4,
                  }}
                />
              ))}
            </div>
            <div
              className="flex justify-between"
              style={{ fontFamily: 'var(--font-geist-mono)', fontSize: 9, color: 'var(--ink-faint)', marginTop: 6 }}
            >
              {WEEK_DAY_LABELS.map((l, i) => (
                <span key={i}>{l}</span>
              ))}
            </div>
          </Card>
          <SideCard />
        </div>
      </div>

      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.45fr) minmax(0,1fr)', gap: 14 }}>
        <Card style={{ borderRadius: 18 }}>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Recent content</span>
            <button
              type="button"
              onClick={() => router.push('/content')}
              className="ml-auto cursor-pointer bg-transparent border-none"
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}
            >
              Open library
            </button>
          </div>
          {recentPosts.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', padding: '16px 0' }}>
              No saved content yet. Create your first post to see it here.
            </div>
          ) : (
            recentPosts.map((p) => (
              <div
                key={p.id}
                className="flex items-center gap-3"
                style={{ padding: '9px 0', borderTop: '1px solid var(--border-hairline)' }}
              >
                <div
                  className="flex-none flex items-center justify-center"
                  style={{ width: 28, height: 28, borderRadius: 9, background: 'rgba(11,126,133,.09)' }}
                >
                  <svg width="13" height="13" viewBox="0 0 16 16" fill="var(--accent)">
                    <path d="M8 1.5 L9.6 6.4 L14.5 8 L9.6 9.6 L8 14.5 L6.4 9.6 L1.5 8 L6.4 6.4 Z" />
                  </svg>
                </div>
                <div className="flex-1 min-w-0">
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' }}>{p.title || 'Untitled'}</div>
                  <div
                    className="whitespace-nowrap overflow-hidden text-ellipsis"
                    style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 1 }}
                  >
                    {(p.hook || p.caption || '').slice(0, 80)}
                  </div>
                </div>
                <button
                  type="button"
                  onClick={() => {
                    loadStudio({
                      biz: p.biz,
                      editingPostId: p.id,
                      generated: true,
                      caption: p.caption ?? '',
                      captionLive: p.caption ?? '',
                      ...(p.hook ? { hooks: [p.hook], hookIdx: 0 } : {}),
                    });
                    router.push('/create');
                  }}
                  className="flex-none cursor-pointer bg-transparent"
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--accent)',
                    border: '1px solid rgba(11,126,133,.35)',
                    borderRadius: 999,
                    padding: '3px 10px',
                  }}
                >
                  Edit
                </button>
              </div>
            ))
          )}
        </Card>

        <Card style={{ borderRadius: 18, display: 'flex', flexDirection: 'column' }}>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>From your idea inbox</span>
            <button
              type="button"
              onClick={() => router.push('/ideas')}
              className="ml-auto cursor-pointer bg-transparent border-none"
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}
            >
              Open Ideas
            </button>
          </div>
          {topIdeas.length === 0 ? (
            <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', padding: '16px 0' }}>
              No ideas yet. Capture one on the Ideas page.
            </div>
          ) : (
            topIdeas.map((i) => (
              <div
                key={i.id}
                className="flex items-center gap-2.5"
                style={{ padding: '9px 0', borderTop: '1px solid var(--border-hairline)' }}
              >
                <span
                  className="flex-none"
                  style={{
                    fontFamily: 'var(--font-geist-mono)',
                    fontSize: 10,
                    fontWeight: 600,
                    color: 'var(--accent)',
                    background: 'rgba(11,126,133,.09)',
                    borderRadius: 6,
                    padding: '3px 6px',
                  }}
                >
                  {i.score}
                </span>
                <span
                  className="flex-1 min-w-0 whitespace-nowrap overflow-hidden text-ellipsis"
                  style={{ fontSize: 12.5, fontWeight: 500, color: 'var(--ink)' }}
                >
                  {i.text}
                </span>
                <button
                  type="button"
                  onClick={() => {
                    loadStudio({
                      prompt: i.text,
                      biz: i.biz,
                      generate: true,
                    } as Partial<StudioState> & { generate: true });
                    router.push('/create');
                  }}
                  className="flex-none cursor-pointer bg-transparent"
                  style={{
                    fontSize: 11,
                    fontWeight: 600,
                    color: 'var(--accent)',
                    border: '1px solid rgba(11,126,133,.35)',
                    borderRadius: 999,
                    padding: '3px 10px',
                  }}
                >
                  Create
                </button>
              </div>
            ))
          )}
          <div style={{ flex: 1 }} />
          <div
            style={{
              fontSize: 11,
              color: 'var(--ink-muted)',
              borderTop: '1px solid var(--border-hairline)',
              paddingTop: 9,
            }}
          >
            {scopedIdeas.length} {scopedIdeas.length === 1 ? 'idea' : 'ideas'} for {wsBizName}
          </div>
        </Card>
      </div>
    </div>
  );
}
