'use client';

import type { DecoratedPost } from '@/lib/posts/decorate';
import { useUiStore } from '@/lib/store/uiStore';

export interface TopPostsProps {
  posts: DecoratedPost[];
}

export function TopPosts({ posts }: TopPostsProps) {
  const openDrawer = useUiStore((s) => s.openDrawer);

  return (
    <div>
      <div style={{ fontSize: 13, fontWeight: 600, marginBottom: 4 }}>Top posts</div>
      {posts.map((p, i) => (
        <div
          key={p.id}
          onClick={() => openDrawer(p.id)}
          className="flex items-center cursor-pointer"
          style={{ gap: 11, padding: '9px 0', borderTop: '1px solid var(--border-hairline)' }}
        >
          <span
            className="font-[family-name:var(--font-geist-mono)]"
            style={{ fontSize: 10, color: 'var(--ink-faint)', width: 14 }}
          >
            {i + 1}
          </span>
          <div className="flex-none" style={{ width: 30, height: 30, borderRadius: 8, background: p.thumb }} />
          <div
            className="grid place-items-center flex-none"
            style={{ width: 18, height: 18, borderRadius: 6, background: p.pColor }}
          >
            <svg width={10} height={10} viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round">
              <path d={p.pGlyph} />
            </svg>
          </div>
          <span
            className="flex-1 whitespace-nowrap overflow-hidden text-ellipsis"
            style={{ minWidth: 0, fontSize: 12, fontWeight: 500 }}
          >
            {p.title}
          </span>
          <span
            className="font-[family-name:var(--font-geist-mono)]"
            style={{ fontSize: 10, color: 'var(--accent)', fontWeight: 600 }}
          >
            {p.er} ER
          </span>
          <span
            className="font-[family-name:var(--font-geist-mono)]"
            style={{ fontSize: 10, color: 'var(--ink-muted)' }}
          >
            {p.reach}
          </span>
        </div>
      ))}
      {posts.length === 0 && (
        <div style={{ fontSize: 12, color: 'var(--ink-muted)', padding: '12px 0' }}>No published posts yet.</div>
      )}
    </div>
  );
}

export default TopPosts;
