'use client';

import type { DecoratedPost } from '@/lib/posts/decorate';
import PostCard from './PostCard';

export function UnscheduledSidebar({
  posts,
  onOpenPost,
  onNewDraft,
}: {
  posts: DecoratedPost[];
  onOpenPost: (id: string) => void;
  onNewDraft: () => void;
}) {
  return (
    <div
      style={{
        width: 246,
        flexShrink: 0,
        display: 'flex',
        flexDirection: 'column',
        background: 'var(--surface)',
        borderLeft: '1px solid var(--border-strong)',
        minHeight: 0,
      }}
    >
      <div style={{ padding: '14px 15px 10px', borderBottom: '1px solid var(--border-hairline)' }}>
        <div style={{ display: 'flex', alignItems: 'baseline', gap: 7 }}>
          <span style={{ fontSize: 13, fontWeight: 600, color: 'var(--ink)' }}>Unscheduled</span>
          <span style={{ fontSize: 11, color: 'var(--ink-muted)' }}>{posts.length}</span>
        </div>
        <div style={{ fontSize: 10.5, color: 'var(--ink-muted)', marginTop: 3 }}>
          Drag onto a day to schedule it
        </div>
      </div>

      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          padding: '10px 12px',
          display: 'flex',
          flexDirection: 'column',
          gap: 8,
        }}
      >
        {posts.length === 0 ? (
          <div style={{ fontSize: 11.5, color: 'var(--ink-muted)', padding: '8px 2px' }}>
            Nothing waiting — you&rsquo;re all scheduled.
          </div>
        ) : (
          posts.map((p) => (
            <PostCard key={p.id} post={p} wasUnscheduled onClick={() => onOpenPost(p.id)} />
          ))
        )}
      </div>

      <div style={{ padding: '11px 12px', borderTop: '1px solid var(--border-hairline)' }}>
        <button
          type="button"
          onClick={onNewDraft}
          className="w-full transition-colors duration-150"
          style={{
            border: '1px dashed var(--border-strong)',
            borderRadius: 'var(--radius-input)',
            padding: 8,
            textAlign: 'center',
            fontSize: 11.5,
            fontWeight: 600,
            color: 'var(--ink-muted)',
            background: 'transparent',
            cursor: 'pointer',
          }}
        >
          + Create new draft
        </button>
      </div>
    </div>
  );
}

export default UnscheduledSidebar;
