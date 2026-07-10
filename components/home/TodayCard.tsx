'use client';

import { useRouter } from 'next/navigation';
import { useUiStore } from '@/lib/store/uiStore';
import type { DecoratedPost } from '@/lib/posts/decorate';

export default function TodayCard({ posts }: { posts: DecoratedPost[] }) {
  const router = useRouter();
  const openDrawer = useUiStore((s) => s.openDrawer);

  return (
    <div
      className="flex flex-col"
      style={{
        background: 'var(--surface)',
        borderRadius: 18,
        boxShadow: 'var(--shadow-card)',
        padding: '16px 18px',
      }}
    >
      <div className="flex items-baseline gap-2 mb-1.5">
        <span style={{ fontSize: 13.5, fontWeight: 600, color: 'var(--ink)' }}>Today</span>
        <span style={{ fontSize: 11.5, color: 'var(--ink-muted)' }}>{posts.length} scheduled</span>
        <span
          onClick={() => router.push('/calendar')}
          className="ml-auto cursor-pointer"
          style={{ fontSize: 11.5, fontWeight: 600, color: 'var(--accent)' }}
        >
          Open calendar
        </span>
      </div>
      {posts.length === 0 ? (
        <div style={{ fontSize: 12.5, color: 'var(--ink-muted)', padding: '9px 0' }}>
          Nothing scheduled for today.
        </div>
      ) : (
        posts.map((p) => (
          <div
            key={p.id}
            onClick={() => openDrawer(p.id)}
            className="flex items-center gap-3 cursor-pointer"
            style={{ padding: '9px 0', borderTop: '1px solid var(--border-hairline)' }}
          >
            <span
              className="flex-none"
              style={{ width: 40, fontFamily: 'var(--font-geist-mono)', fontSize: 11, color: 'var(--ink-muted)' }}
            >
              {p.time}
            </span>
            <div
              className="flex-none flex items-center justify-center"
              style={{ width: 20, height: 20, borderRadius: 6, background: p.pColor }}
            >
              <svg width="11" height="11" viewBox="0 0 12 12" fill="none" stroke="#fff" strokeWidth={1.2} strokeLinejoin="round">
                <path d={p.pGlyph} />
              </svg>
            </div>
            <div className="flex-none" style={{ width: 34, height: 34, borderRadius: 9, background: p.thumb }} />
            <div className="flex-1 min-w-0">
              <div
                className="whitespace-nowrap overflow-hidden text-ellipsis"
                style={{ fontSize: 13, fontWeight: 500, color: 'var(--ink)' }}
              >
                {p.title}
              </div>
              <div style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{p.meta}</div>
            </div>
            <span
              className="flex-none"
              style={{
                padding: '3px 9px',
                background: p.stBg,
                color: p.stColor,
                borderRadius: 999,
                fontSize: 10.5,
                fontWeight: 600,
              }}
            >
              {p.stLabel}
            </span>
          </div>
        ))
      )}
    </div>
  );
}
