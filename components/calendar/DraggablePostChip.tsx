'use client';

import { useDraggable } from '@dnd-kit/core';
import type { DecoratedPost } from '@/lib/posts/decorate';

export function DraggablePostChip({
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
    <button
      ref={setNodeRef}
      type="button"
      {...listeners}
      {...attributes}
      onClick={(e) => {
        e.stopPropagation();
        onClick();
      }}
      style={{
        ...style,
        display: 'flex',
        alignItems: 'center',
        gap: 4,
        width: '100%',
        textAlign: 'left',
        background: 'var(--surface)',
        border: '1px solid var(--border)',
        borderLeft: `2.5px solid ${post.bizColor}`,
        borderRadius: 6,
        padding: '3px 6px',
        cursor: 'grab',
        touchAction: 'none',
      }}
    >
      <svg width="9" height="9" viewBox="0 0 12 12" style={{ flexShrink: 0 }}>
        <path
          d={post.pGlyph}
          fill="none"
          stroke={post.pColor}
          strokeWidth="1.2"
          strokeLinecap="round"
          strokeLinejoin="round"
        />
      </svg>
      <span
        style={{
          fontFamily: 'var(--font-mono, monospace)',
          fontSize: 9.5,
          color: 'var(--ink-muted)',
          flexShrink: 0,
        }}
      >
        {post.time}
      </span>
      <span
        style={{
          fontSize: 10.5,
          color: 'var(--ink)',
          overflow: 'hidden',
          textOverflow: 'ellipsis',
          whiteSpace: 'nowrap',
        }}
      >
        {post.title}
      </span>
    </button>
  );
}

export default DraggablePostChip;
