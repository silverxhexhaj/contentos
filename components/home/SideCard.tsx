'use client';

import { useAppStore } from '@/lib/store/appStore';
import { useUiStore } from '@/lib/store/uiStore';
import { usePostsStore } from '@/lib/store/postsStore';
import { SEED } from '@/lib/seed';
import type { BizId } from '@/lib/seed/types';

export default function SideCard() {
  const scope = useAppStore((s) => s.scope);
  const setWorkspace = useAppStore((s) => s.setWorkspace);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const posts = usePostsStore((s) => s.posts);

  const isAll = scope === 'all';

  const rows = isAll
    ? Object.values(SEED.businesses).map((b) => ({
        key: b.id,
        color: b.color,
        short: b.short,
        label: b.name,
        right: `${posts.filter((p) => p.biz === b.id && p.day >= 6 && p.day <= 12).length} this wk`,
        onClick: () => setWorkspace(b.id),
      }))
    : posts
        .filter((p) => p.status === 'draft' || p.status === 'failed')
        .slice(0, 3)
        .map((p) => {
          const status = SEED.statuses.find((st) => st.id === p.status);
          return {
            key: p.id,
            color: status?.color ?? '#647070',
            short: '!',
            label: p.title,
            right: status?.label ?? p.status,
            onClick: () => openDrawer(p.id),
          };
        });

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
      <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>
        {isAll ? 'Across businesses' : 'Needs attention'}
      </span>
      {rows.length === 0 ? (
        <div style={{ fontSize: 12, color: 'var(--ink-muted)' }}>Nothing needs attention right now.</div>
      ) : (
        rows.map((r) => (
          <div
            key={r.key}
            onClick={r.onClick}
            className="flex items-center gap-2 cursor-pointer"
            style={{ fontSize: 12, padding: '2px 0' }}
          >
            <div
              className="flex-none flex items-center justify-center"
              style={{ width: 18, height: 18, borderRadius: 6, background: r.color, color: '#f3f6f6', fontSize: 8, fontWeight: 600 }}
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
          </div>
        ))
      )}
    </div>
  );
}
