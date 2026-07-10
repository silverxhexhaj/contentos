'use client';

import { useDroppable } from '@dnd-kit/core';
import type { DecoratedPost } from '@/lib/posts/decorate';
import DraggablePostChip from './DraggablePostChip';

const DOW = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

function cellInfo(i: number) {
  const inMonth = i >= 2 && i <= 32;
  const num = inMonth ? i - 1 : i < 2 ? 29 + i : i - 32;
  const today = inMonth && num === 10;
  return { inMonth, num, today };
}

function DayCell({
  num,
  today,
  posts,
  onOpenPost,
  onEmptyClick,
}: {
  num: number;
  today: boolean;
  posts: DecoratedPost[];
  onOpenPost: (id: string) => void;
  onEmptyClick: (day: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${num}`, data: { day: num } });
  const shown = posts.slice(0, 3);
  const more = posts.length - shown.length;

  return (
    <div
      ref={setNodeRef}
      onClick={() => onEmptyClick(num)}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 3,
        minHeight: 96,
        padding: 6,
        background: isOver ? 'var(--border-hairline)' : 'var(--surface)',
        border: '1px solid var(--border-hairline)',
        cursor: 'pointer',
        overflow: 'hidden',
      }}
    >
      <div style={{ display: 'flex', justifyContent: 'flex-end' }}>
        {today ? (
          <span
            style={{
              width: 20,
              height: 20,
              borderRadius: '50%',
              background: 'var(--accent)',
              color: '#fff',
              fontSize: 11,
              fontWeight: 600,
              display: 'inline-flex',
              alignItems: 'center',
              justifyContent: 'center',
            }}
          >
            {num}
          </span>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--ink-muted)', padding: '2px 4px' }}>{num}</span>
        )}
      </div>
      <div style={{ display: 'flex', flexDirection: 'column', gap: 3 }}>
        {shown.map((p) => (
          <DraggablePostChip
            key={p.id}
            post={p}
            wasUnscheduled={false}
            onClick={() => onOpenPost(p.id)}
          />
        ))}
        {more > 0 && (
          <span style={{ fontSize: 10, color: 'var(--ink-muted)', padding: '2px 6px' }}>
            +{more} more
          </span>
        )}
      </div>
    </div>
  );
}

export function MonthGrid({
  postsByDay,
  onOpenPost,
  onEmptyClick,
}: {
  postsByDay: Map<number, DecoratedPost[]>;
  onOpenPost: (id: string) => void;
  onEmptyClick: (day: number) => void;
}) {
  const cells = Array.from({ length: 35 }, (_, i) => cellInfo(i));

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', overflow: 'hidden' }}>
      <div
        style={{
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          borderBottom: '1px solid var(--border)',
        }}
      >
        {DOW.map((d) => (
          <div
            key={d}
            style={{
              fontFamily: 'var(--font-mono, monospace)',
              fontSize: 10,
              letterSpacing: '0.06em',
              color: 'var(--ink-muted)',
              padding: '6px 8px',
              textAlign: 'left',
            }}
          >
            {d}
          </div>
        ))}
      </div>
      <div
        style={{
          flex: 1,
          overflowY: 'auto',
          display: 'grid',
          gridTemplateColumns: 'repeat(7, 1fr)',
          gridAutoRows: 'minmax(96px, 1fr)',
        }}
      >
        {cells.map((c, i) =>
          c.inMonth ? (
            <DayCell
              key={i}
              num={c.num}
              today={c.today}
              posts={postsByDay.get(c.num) ?? []}
              onOpenPost={onOpenPost}
              onEmptyClick={onEmptyClick}
            />
          ) : (
            <div
              key={i}
              style={{
                background: 'var(--bg)',
                border: '1px solid var(--border-hairline)',
              }}
            />
          )
        )}
      </div>
    </div>
  );
}

export default MonthGrid;
