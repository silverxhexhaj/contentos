'use client';

import { useMemo } from 'react';
import { useUiStore } from '@/lib/store/uiStore';
import { useScopedPosts } from '@/lib/store/tenancy';
import { SEED } from '@/lib/seed';
import { addDays, dateFromKey, dateKeyFromDate, startOfWeekMonday } from '@/lib/posts/dates';

export default function SideCard() {
  const openDrawer = useUiStore((s) => s.openDrawer);
  const posts = useScopedPosts();

  const weekStart = startOfWeekMonday(new Date());
  const weekEnd = dateKeyFromDate(addDays(weekStart, 6));
  const weekStartKey = dateKeyFromDate(weekStart);

  const attention = useMemo(
    () =>
      posts
        .filter((p) => p.status === 'draft' || p.status === 'failed' || p.status === 'approval')
        .slice(0, 5)
        .map((p) => {
          const status = SEED.statuses.find((st) => st.id === p.status);
          return {
            key: p.id,
            color: status?.color ?? '#647070',
            short: '!',
            label: p.title || 'Untitled',
            right: status?.label ?? p.status,
            onClick: () => openDrawer(p.id),
          };
        }),
    [posts, openDrawer]
  );

  const thisWeekCount = posts.filter((p) => {
    const key = dateKeyFromDate(dateFromKey(p.day));
    return key >= weekStartKey && key <= weekEnd;
  }).length;

  return (
    <div
      className="flex flex-col gap-2 flex-1"
      style={{
        background: 'var(--surface)',
        borderRadius: 18,
        boxShadow: 'var(--shadow-card)',
        padding: '14px 18px',
      }}
    >
      <div className="flex items-baseline justify-between">
        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Needs attention</span>
        <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{thisWeekCount} this week</span>
      </div>
      {attention.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Nothing needs attention right now.</div>
      ) : (
        attention.map((r) => (
          <button
            key={r.key}
            type="button"
            onClick={r.onClick}
            className="flex items-center gap-2 cursor-pointer bg-transparent border-none text-left w-full"
            style={{ fontSize: 12, padding: '2px 0' }}
          >
            <div
              className="flex-none flex items-center justify-center"
              style={{
                width: 18,
                height: 18,
                borderRadius: 6,
                background: r.color,
                color: '#f3f6f6',
                fontSize: 8,
                fontWeight: 600,
              }}
            >
              {r.short}
            </div>
            <span
              className="flex-1 min-w-0 whitespace-nowrap overflow-hidden text-ellipsis"
              style={{ color: 'var(--ink)' }}
            >
              {r.label}
            </span>
            <span className="flex-none" style={{ color: 'var(--ink-muted)', fontSize: 11 }}>
              {r.right}
            </span>
          </button>
        ))
      )}
    </div>
  );
}
