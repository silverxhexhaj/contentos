'use client';

import { useDroppable } from '@dnd-kit/core';
import type { DecoratedPost } from '@/lib/posts/decorate';
import PostCard from './PostCard';

const DAYS = [6, 7, 8, 9, 10, 11, 12];
const LABELS = ['Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat', 'Sun'];
const BEST = ['09:30', '11:00', '12:30', '09:00', '18:00', '11:30', '17:00'];

function DayColumn({
  day,
  label,
  best,
  showBest,
  posts,
  onOpenPost,
}: {
  day: number;
  label: string;
  best: string;
  showBest: boolean;
  posts: DecoratedPost[];
  onOpenPost: (id: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${day}`, data: { day } });
  const isToday = day === 10;

  return (
    <div
      ref={setNodeRef}
      style={{
        display: 'flex',
        flexDirection: 'column',
        gap: 7,
        minWidth: 0,
        padding: 9,
        borderRadius: 'var(--radius-card)',
        border: '1px solid var(--border)',
        background: isOver ? 'var(--border-hairline)' : isToday ? 'var(--surface)' : 'var(--surface)',
        boxShadow: isToday ? 'inset 0 0 0 1.5px var(--accent)' : undefined,
        overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, color: isToday ? 'var(--accent)' : 'var(--ink)' }}>
          {label} {day}
        </span>
        <span style={{ flex: 1 }} />
        <span style={{ fontFamily: 'var(--font-geist-mono)', fontSize: 9, color: 'var(--ink-muted)' }}>
          {posts.length}
        </span>
      </div>
      {showBest && (
        <div
          style={{
            fontSize: 9.5,
            color: 'var(--accent)',
            border: '1px dashed color-mix(in srgb, var(--accent) 45%, transparent)',
            borderRadius: 8,
            padding: '5px 8px',
          }}
        >
          Best: {best}
        </div>
      )}
      {posts.map((p) => (
        <PostCard key={p.id} post={p} wasUnscheduled={false} onClick={() => onOpenPost(p.id)} />
      ))}
    </div>
  );
}

export function WeekView({
  postsByDay,
  best,
  onOpenPost,
}: {
  postsByDay: Map<number, DecoratedPost[]>;
  best: boolean;
  onOpenPost: (id: string) => void;
}) {
  return (
    <div
      style={{
        height: '100%',
        display: 'grid',
        gridTemplateColumns: 'repeat(7, 1fr)',
        gap: 9,
        overflow: 'hidden',
      }}
    >
      {DAYS.map((day, i) => (
        <DayColumn
          key={day}
          day={day}
          label={LABELS[i]}
          best={BEST[i]}
          showBest={best}
          posts={postsByDay.get(day) ?? []}
          onOpenPost={onOpenPost}
        />
      ))}
    </div>
  );
}

export default WeekView;
