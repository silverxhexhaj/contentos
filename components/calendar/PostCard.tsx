'use client';

import { useDraggable } from '@dnd-kit/core';
import type { DecoratedPost } from '@/lib/posts/decorate';
import { StatusPill } from '@/components/ui';
import type { Status } from '@/components/ui';

export function PostCard({
  post,
  wasUnscheduled,
  onClick,
}: {
  post: DecoratedPost;
  wasUnscheduled: boolean;
  onClick: () => void;
}) {
  const { attributes, listeners, setNodeRef, transform, isDragging } = useDraggable({
    id: `post-${post.id}`,
    data: { postId: post.id, wasUnscheduled },
  });

  const style: React.CSSProperties = {
    transform: transform ? `translate3d(${transform.x}px, ${transform.y}px, 0)` : undefined,
    opacity: isDragging ? 0.4 : 1,
  };

  return (
    <div
      ref={setNodeRef}
      {...listeners}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{
        ...style,
        display: 'flex',
        flexDirection: 'column',
        gap: 4,
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderLeft: `2.5px solid ${post.bizColor}`,
        borderRadius: 'var(--radius-input)',
        padding: 8,
        cursor: 'grab',
        touchAction: 'none',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span
          style={{
            width: 16,
            height: 16,
            borderRadius: 4,
            background: post.pColor,
            display: 'inline-flex',
            alignItems: 'center',
            justifyContent: 'center',
            flexShrink: 0,
          }}
        >
          <svg width="9" height="9" viewBox="0 0 12 12">
            <path d={post.pGlyph} fill="none" stroke="#fff" strokeWidth="1.2" strokeLinecap="round" strokeLinejoin="round" />
          </svg>
        </span>
        <span style={{ fontFamily: 'var(--font-mono, monospace)', fontSize: 10.5, color: 'var(--ink-muted)' }}>
          {post.time}
        </span>
        <span style={{ flex: 1 }} />
        <StatusPill status={post.status as Status} />
      </div>
      <div
        style={{
          fontSize: 11.5,
          color: 'var(--ink)',
          lineHeight: 1.35,
          display: '-webkit-box',
          WebkitLineClamp: 2,
          WebkitBoxOrient: 'vertical',
          overflow: 'hidden',
        }}
      >
        {post.title}
      </div>
    </div>
  );
}

export default PostCard;
