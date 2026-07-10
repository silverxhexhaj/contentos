'use client';

import type * as React from 'react';
import type { DecoratedPost } from '@/lib/posts/decorate';
import { StatusPill } from '@/components/ui';
import type { Status } from '@/components/ui';

export interface LibraryTableProps {
  posts: DecoratedPost[];
  selected: Record<string, boolean>;
  onToggleSelect: (id: string) => void;
  onOpen: (id: string) => void;
}

const thStyle: React.CSSProperties = {
  textAlign: 'left',
  padding: '8px 12px',
  fontSize: 10,
  fontWeight: 600,
  letterSpacing: '0.04em',
  textTransform: 'uppercase',
  color: 'var(--ink-muted)',
  fontFamily: 'var(--font-geist-mono)',
  borderBottom: '1px solid var(--border)',
  whiteSpace: 'nowrap',
};

const tdStyle: React.CSSProperties = {
  padding: '10px 12px',
  fontSize: 12,
  color: 'var(--ink)',
  borderBottom: '1px solid var(--border-hairline)',
  verticalAlign: 'middle',
};

export function LibraryTable({ posts, selected, onToggleSelect, onOpen }: LibraryTableProps) {
  return (
    <div
      style={{
        border: '1px solid var(--border)',
        borderRadius: 'var(--radius-card)',
        overflow: 'hidden',
        background: 'var(--surface)',
      }}
    >
      <table style={{ width: '100%', borderCollapse: 'collapse' }}>
        <thead>
          <tr>
            <th style={{ ...thStyle, width: 32 }} />
            <th style={thStyle}>Title</th>
            <th style={thStyle}>Business</th>
            <th style={thStyle}>Platform</th>
            <th style={thStyle}>Type</th>
            <th style={thStyle}>Campaign</th>
            <th style={thStyle}>Status</th>
            <th style={thStyle}>Date</th>
          </tr>
        </thead>
        <tbody>
          {posts.map((post) => {
            const isSelected = !!selected[post.id];
            return (
              <tr
                key={post.id}
                onClick={() => onOpen(post.id)}
                className="cursor-pointer transition-colors duration-150 hover:bg-[var(--border-hairline)]"
                style={{ background: isSelected ? 'var(--border-hairline)' : undefined }}
              >
                <td style={tdStyle}>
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
                      width: 18,
                      height: 18,
                      borderRadius: 5,
                      border: `1.5px solid ${isSelected ? 'var(--accent)' : 'var(--border-strong)'}`,
                      background: isSelected ? 'var(--accent)' : 'transparent',
                      color: '#fff',
                      fontSize: 10,
                      lineHeight: 1,
                    }}
                  >
                    {isSelected ? '✓' : ''}
                  </button>
                </td>
                <td style={tdStyle}>
                  <div className="flex items-center gap-2.5">
                    <span
                      className="shrink-0"
                      style={{
                        width: 32,
                        height: 32,
                        borderRadius: 6,
                        background: post.thumb,
                      }}
                    />
                    <span
                      style={{
                        fontWeight: 500,
                        maxWidth: 320,
                        overflow: 'hidden',
                        textOverflow: 'ellipsis',
                        whiteSpace: 'nowrap',
                      }}
                    >
                      {post.title}
                    </span>
                  </div>
                </td>
                <td style={tdStyle}>
                  <div className="flex items-center gap-1.5">
                    <span
                      className="inline-block shrink-0 rounded-full"
                      style={{ width: 7, height: 7, background: post.bizColor }}
                    />
                    {post.bizName}
                  </div>
                </td>
                <td style={tdStyle}>{post.pName}</td>
                <td style={tdStyle}>{post.type}</td>
                <td style={tdStyle}>{post.camp || '—'}</td>
                <td style={tdStyle}>
                  <StatusPill status={post.status as Status} />
                </td>
                <td
                  style={{
                    ...tdStyle,
                    fontFamily: 'var(--font-geist-mono)',
                    color: 'var(--ink-muted)',
                    whiteSpace: 'nowrap',
                  }}
                >
                  {post.dateLabel}
                </td>
              </tr>
            );
          })}
        </tbody>
      </table>
    </div>
  );
}

export default LibraryTable;
