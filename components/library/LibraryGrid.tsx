'use client';

import type { DecoratedPost } from '@/lib/posts/decorate';
import { StatusPill } from '@/components/ui';
import type { Status } from '@/components/ui';

export interface LibraryGridProps {
  posts: DecoratedPost[];
  selected: Record<string, boolean>;
  onToggleSelect: (id: string) => void;
  onOpen: (id: string) => void;
}

export function LibraryGrid({ posts, selected, onToggleSelect, onOpen }: LibraryGridProps) {
  return (
    <div
      style={{
        display: 'grid',
        gridTemplateColumns: 'repeat(auto-fill, minmax(212px, 1fr))',
        gap: 14,
      }}
    >
      {posts.map((post) => {
        const isSelected = !!selected[post.id];
        return (
          <div
            key={post.id}
            onClick={() => onOpen(post.id)}
            role="button"
            tabIndex={0}
            onKeyDown={(e) => {
              if (e.key === 'Enter') onOpen(post.id);
            }}
            className="cursor-pointer transition-shadow duration-150 hover:shadow-[var(--shadow-hover)]"
            style={{
              background: 'var(--surface)',
              border: `1px solid ${isSelected ? 'var(--accent)' : 'var(--border)'}`,
              borderRadius: 'var(--radius-card)',
              overflow: 'hidden',
              boxShadow: 'var(--shadow-card)',
            }}
          >
            <div
              style={{
                position: 'relative',
                height: 110,
                background: post.thumb,
              }}
            >
              <button
                type="button"
                onClick={(e) => {
                  e.stopPropagation();
                  onToggleSelect(post.id);
                }}
                aria-label={isSelected ? 'Deselect post' : 'Select post'}
                aria-pressed={isSelected}
                className="inline-flex items-center justify-center"
                style={{
                  position: 'absolute',
                  top: 8,
                  left: 8,
                  width: 20,
                  height: 20,
                  borderRadius: 6,
                  border: `1.5px solid ${isSelected ? 'var(--accent)' : 'rgba(255,255,255,0.85)'}`,
                  background: isSelected ? 'var(--accent)' : 'rgba(255,255,255,0.55)',
                  color: '#fff',
                  fontSize: 11,
                  lineHeight: 1,
                }}
              >
                {isSelected ? '✓' : ''}
              </button>
              <span
                className="inline-flex items-center justify-center"
                style={{
                  position: 'absolute',
                  top: 8,
                  right: 8,
                  width: 22,
                  height: 22,
                  borderRadius: 6,
                  background: post.pColor,
                }}
                title={post.pName}
              >
                <svg width="11" height="11" viewBox="0 0 12 12" fill="none" xmlns="http://www.w3.org/2000/svg">
                  <path d={post.pGlyph} stroke="#fff" strokeWidth="1" fill="none" />
                </svg>
              </span>
            </div>
            <div style={{ padding: '10px 12px 12px' }}>
              <div
                style={{
                  fontSize: 12.5,
                  fontWeight: 600,
                  color: 'var(--ink)',
                  display: '-webkit-box',
                  WebkitLineClamp: 2,
                  WebkitBoxOrient: 'vertical',
                  overflow: 'hidden',
                  minHeight: '2.6em',
                  lineHeight: 1.3,
                }}
              >
                {post.title}
              </div>
              <div
                className="flex items-center gap-1.5"
                style={{ marginTop: 8, fontSize: 10.5, color: 'var(--ink-muted)' }}
              >
                <span
                  className="inline-block shrink-0 rounded-full"
                  style={{ width: 7, height: 7, background: post.bizColor }}
                />
                <span
                  style={{
                    overflow: 'hidden',
                    textOverflow: 'ellipsis',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {post.type} · {post.dateLabel}
                </span>
              </div>
              <div style={{ marginTop: 8 }}>
                <StatusPill status={post.status as Status} />
              </div>
            </div>
          </div>
        );
      })}
    </div>
  );
}

export default LibraryGrid;
