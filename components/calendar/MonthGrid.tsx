'use client';

import { useDroppable } from '@dnd-kit/core';
import type { DecoratedPost } from '@/lib/posts/decorate';
import {
  daysInMonth,
  monthGridStartOffset,
  toDateKey,
} from '@/lib/posts/dates';
import DraggablePostChip from './DraggablePostChip';

const DOW = ['MON', 'TUE', 'WED', 'THU', 'FRI', 'SAT', 'SUN'];

type Cell =
  | { kind: 'empty'; key: string }
  | { kind: 'day'; key: string; dateKey: number; dayNum: number; today: boolean };

function buildCells(year: number, month: number, todayKey: number): Cell[] {
  const offset = monthGridStartOffset(year, month);
  const count = daysInMonth(year, month);
  const total = Math.ceil((offset + count) / 7) * 7;
  const cells: Cell[] = [];
  for (let i = 0; i < total; i++) {
    const dayNum = i - offset + 1;
    if (dayNum < 1 || dayNum > count) {
      cells.push({ kind: 'empty', key: `e-${i}` });
      continue;
    }
    const dateKey = toDateKey(year, month, dayNum);
    cells.push({
      kind: 'day',
      key: `d-${dateKey}`,
      dateKey,
      dayNum,
      today: dateKey === todayKey,
    });
  }
  return cells;
}

function DayCell({
  dateKey,
  dayNum,
  today,
  posts,
  onOpenPost,
  onEmptyClick,
}: {
  dateKey: number;
  dayNum: number;
  today: boolean;
  posts: DecoratedPost[];
  onOpenPost: (id: string) => void;
  onEmptyClick: (dateKey: number) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${dateKey}`, data: { day: dateKey } });
  const shown = posts.slice(0, 3);
  const more = posts.length - shown.length;

  return (
    <div
      ref={setNodeRef}
      onClick={() => onEmptyClick(dateKey)}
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
            {dayNum}
          </span>
        ) : (
          <span style={{ fontSize: 11, color: 'var(--ink-muted)', padding: '2px 4px' }}>{dayNum}</span>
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
  year,
  month,
  postsByDay,
  onOpenPost,
  onEmptyClick,
}: {
  year: number;
  month: number;
  postsByDay: Map<number, DecoratedPost[]>;
  onOpenPost: (id: string) => void;
  onEmptyClick: (dateKey: number) => void;
}) {
  const todayKey = toDateKey(new Date().getFullYear(), new Date().getMonth() + 1, new Date().getDate());
  const cells = buildCells(year, month, todayKey);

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
        {cells.map((c) =>
          c.kind === 'day' ? (
            <DayCell
              key={c.key}
              dateKey={c.dateKey}
              dayNum={c.dayNum}
              today={c.today}
              posts={postsByDay.get(c.dateKey) ?? []}
              onOpenPost={onOpenPost}
              onEmptyClick={onEmptyClick}
            />
          ) : (
            <div
              key={c.key}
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
