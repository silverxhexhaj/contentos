'use client';

import { useMemo } from 'react';
import { useRouter } from 'next/navigation';
import { useAppStore } from '@/lib/store/appStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { useBusinessStore } from '@/lib/store/businessStore';
import { useStudioStore, type StudioState } from '@/lib/store/studioStore';
import { decoratePost } from '@/lib/posts/decorate';
import {
  addDays,
  dateFromKey,
  dateKeyFromDate,
  formatDateLabel,
  startOfWeekMonday,
} from '@/lib/posts/dates';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';
import { Card } from '@/components/ui';
import PromptBar from '@/components/home/PromptBar';
import QuickFormats from '@/components/home/QuickFormats';
import TodayCard from '@/components/home/TodayCard';
import SideCard from '@/components/home/SideCard';

const WEEK_BAR_HEIGHTS = [38, 62, 30, 55, 88, 20, 44];
const WEEK_DAY_LABELS = ['M', 'T', 'W', 'T', 'F', 'S', 'S'];

const RECENT_GENS: { skill: string; biz: BizId; ago: string }[] = [
  { skill: 'Viral Hook Writer', biz: 'vento', ago: '12m ago' },
  { skill: 'LinkedIn Thought Leadership', biz: 'limited', ago: '1h ago' },
  { skill: 'Carousel Creator', biz: 'amvisa', ago: '3h ago' },
];

export default function HomePage() {
  const router = useRouter();
  const workspace = useAppStore((s) => s.workspace);
  const scope = useAppStore((s) => s.scope);
  const posts = usePostsStore((s) => s.posts);
  const wsBiz = useBusinessStore((s) => s.businesses[workspace as BizId]);
  const loadStudio = useStudioStore((s) => s.loadStudio);

  const isAll = scope === 'all';
  const scopedPosts = useMemo(
    () => (isAll ? posts : posts.filter((p) => p.biz === workspace)),
    [posts, isAll, workspace]
  );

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
      scopedPosts
        .filter((p) => dateKeyFromDate(dateFromKey(p.day)) === todayKey)
        .sort((a, b) => (a.time < b.time ? -1 : 1))
        .map(decoratePost),
    [scopedPosts, todayKey]
  );

  const weekPosts = useMemo(
    () =>
      scopedPosts.filter((p) => {
        const key = dateKeyFromDate(dateFromKey(p.day));
        return key >= weekStartKey && key <= weekEndKey;
      }),
    [scopedPosts, weekStartKey, weekEndKey]
  );

  const wsBizName = wsBiz?.name ?? SEED.businesses[workspace as BizId]?.name ?? workspace;
  const homeContext = `${formatDateLabel(todayKey)} · ${todayPosts.length}${
    todayPosts.length === 1 ? ' post' : ' posts'
  } going out today${isAll ? ' across all businesses' : ` for ${wsBizName}`}`;

  return (
    <div style={{ maxWidth: 1180, margin: '0 auto', padding: '28px', display: 'flex', flexDirection: 'column', gap: 20 }}>
      {/* Greeting */}
      <div className="flex items-end justify-between">
        <div>
          <div style={{ fontSize: 22, fontWeight: 600, letterSpacing: '-0.015em', color: 'var(--ink)' }}>
            Good morning, Silver
          </div>
          <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', marginTop: 4 }}>{homeContext}</div>
        </div>
        <span
          onClick={() => router.push('/calendar')}
          className="cursor-pointer"
          style={{ fontSize: 12, fontWeight: 600, color: 'var(--accent)' }}
        >
          View calendar →
        </span>
      </div>

      {/* AI prompt bar */}
      <PromptBar />

      {/* Quick formats */}
      <QuickFormats />

      {/* Today + This week / Side card */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1fr) 300px', gap: 14 }}>
        <TodayCard posts={todayPosts} />
        <div className="flex flex-col gap-[14px]">
          <Card style={{ borderRadius: 18 }}>
            <div className="flex items-baseline justify-between">
              <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>This week</span>
              <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{weekPosts.length} posts</span>
            </div>
            <div className="flex items-end gap-1.5" style={{ height: 52, marginTop: 12 }}>
              {WEEK_BAR_HEIGHTS.map((h, i) => (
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

      {/* Recent AI generations + Idea inbox */}
      <div style={{ display: 'grid', gridTemplateColumns: 'minmax(0,1.45fr) minmax(0,1fr)', gap: 14 }}>
        <Card style={{ borderRadius: 18 }}>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Recent AI generations</span>
            <span
              onClick={() => router.push('/skills')}
              className="ml-auto cursor-pointer"
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}
            >
              All skills
            </span>
          </div>
          {RECENT_GENS.map((g) => {
            const biz = SEED.businesses[g.biz];
            const gen = SEED.generations[g.biz];
            return (
              <div
                key={g.skill}
                onClick={() => {
                  loadStudio({ biz: g.biz });
                  useStudioStore.getState().editCaption(gen.cap);
                  router.push('/create');
                }}
                className="flex items-center gap-3 cursor-pointer"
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
                  <div style={{ fontSize: 12.5, fontWeight: 600, color: 'var(--ink)' }}>
                    {g.skill} <span style={{ fontWeight: 400, color: 'var(--ink-muted)' }}>· {g.ago}</span>
                  </div>
                  <div
                    className="whitespace-nowrap overflow-hidden text-ellipsis"
                    style={{ fontSize: 11.5, color: 'var(--ink-secondary)', marginTop: 1 }}
                  >
                    {gen.hook}
                  </div>
                </div>
                <div
                  className="flex-none flex items-center justify-center"
                  style={{ width: 18, height: 18, borderRadius: 6, background: biz?.color, color: '#f3f6f6', fontSize: 8, fontWeight: 600 }}
                >
                  {biz?.short}
                </div>
              </div>
            );
          })}
        </Card>

        <Card style={{ borderRadius: 18, display: 'flex', flexDirection: 'column' }}>
          <div className="flex items-baseline gap-2 mb-1.5">
            <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>From your idea inbox</span>
            <span
              onClick={() => router.push('/ideas')}
              className="ml-auto cursor-pointer"
              style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}
            >
              Open Ideas
            </span>
          </div>
          {SEED.ideas.slice(0, 3).map((i) => (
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
              <span
                onClick={() => {
                  loadStudio({ prompt: i.text, biz: i.biz, generate: true } as Partial<StudioState> & {
                    generate: true;
                  });
                  router.push('/create');
                }}
                className="flex-none cursor-pointer"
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
              </span>
            </div>
          ))}
          <div style={{ flex: 1 }} />
          <div
            style={{
              fontSize: 11,
              color: 'var(--ink-muted)',
              borderTop: '1px solid var(--border-hairline)',
              paddingTop: 9,
            }}
          >
            AI scored {SEED.ideas.length} ideas this week — highest potential shown first.
          </div>
        </Card>
      </div>
    </div>
  );
}
