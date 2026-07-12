'use client';

import { useActiveBusinessId, useScopedPosts } from '@/lib/store/tenancy';
import { useBusinessStore } from '@/lib/store/businessStore';
import { formatDateLabel } from '@/lib/posts/dates';
import { Card } from '@/components/ui';

export function WeeklyPlan() {
  const activeBusinessId = useActiveBusinessId();
  const posts = useScopedPosts();
  const biz = useBusinessStore((s) => (activeBusinessId ? s.businesses[activeBusinessId] : null));
  const today = new Date();
  const weekEnd = new Date(today);
  weekEnd.setDate(today.getDate() + 7);
  const rows = posts
    .filter((post) => {
      const date = new Date(`${String(post.day).slice(0, 4)}-${String(post.day).slice(4, 6)}-${String(post.day).slice(6, 8)}T00:00:00`);
      return date >= today && date < weekEnd && ['scheduled', 'ready'].includes(post.status);
    })
    .sort((a, b) => a.day - b.day);

  return (
    <Card style={{ borderRadius: '16px', padding: '15px 17px' }}>
      <div className="flex items-center gap-2 mb-[9px]">
        <span
          className="inline-grid place-items-center text-[8px] font-semibold"
          style={{
            width: 18,
            height: 18,
            borderRadius: 6,
            background: biz?.color ?? '#647070',
            color: '#f3f6f6',
          }}
        >
          {biz?.short ?? '?'}
        </span>
        <span className="text-[13px] font-semibold text-[var(--ink)]">
          Weekly plan — {biz?.name ?? 'No business selected'}
        </span>
      </div>
      {rows.length === 0 ? (
        <div className="text-[12px] text-[var(--ink-muted)]" style={{ padding: '8px 0' }}>
          No scheduled posts for the next seven days.
        </div>
      ) : rows.map((post) => (
        <div
          key={post.id}
          className="flex items-center gap-2.5"
          style={{
            padding: '8px 0',
            borderTop: '1px solid var(--border-hairline)',
          }}
        >
          <span
            className="font-[family-name:var(--font-geist-mono)] text-[9.5px] text-[var(--ink-muted)]"
            style={{ width: 32 }}
          >
            {formatDateLabel(post.day)}
          </span>
          <span className="flex-1 text-[12px] font-medium text-[var(--ink)]">{post.title}</span>
          <span
            className="text-[9px] font-semibold"
            style={{
              padding: '2px 8px',
              background: 'rgba(11,126,133,.08)',
              color: 'var(--accent)',
              borderRadius: 999,
            }}
          >
            {post.type}
          </span>
        </div>
      ))}
    </Card>
  );
}

export default WeeklyPlan;
