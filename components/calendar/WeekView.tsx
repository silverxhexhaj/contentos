'use client';

import { useDroppable } from '@dnd-kit/core';
import type { DecoratedPost } from '@/lib/posts/decorate';
import { addDays, dateKeyFromDate, formatSlotLabel, weekdayShort } from '@/lib/posts/dates';
import { openSlotsForDay } from '@/lib/posts/slots';
import PostCard from './PostCard';

const BEST = ['09:30', '11:00', '12:30', '09:00', '18:00', '11:30', '17:00'];

function DayColumn({
  dateKey,
  label,
  dayNum,
  best,
  showBest,
  isToday,
  posts,
  openSlots,
  onOpenPost,
  onSlotClick,
}: {
  dateKey: number;
  label: string;
  dayNum: number;
  best: string;
  showBest: boolean;
  isToday: boolean;
  posts: DecoratedPost[];
  openSlots: string[];
  onOpenPost: (id: string) => void;
  onSlotClick: (dateKey: number, time: string) => void;
}) {
  const { setNodeRef, isOver } = useDroppable({ id: `day-${dateKey}`, data: { day: dateKey } });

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
        background: isOver ? 'var(--border-hairline)' : 'var(--surface)',
        boxShadow: isToday ? 'inset 0 0 0 1.5px var(--accent)' : undefined,
        overflowY: 'auto',
      }}
    >
      <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
        <span style={{ fontSize: 11.5, fontWeight: 600, color: isToday ? 'var(--accent)' : 'var(--ink)' }}>
          {label} {dayNum}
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
      {openSlots.map((time) => (
        <button
          key={time}
          type="button"
          onClick={() => onSlotClick(dateKey, time)}
          style={{
            fontSize: 9.5,
            color: 'var(--ink-muted)',
            border: '1px dashed var(--border-strong)',
            borderRadius: 8,
            padding: '5px 8px',
            background: 'transparent',
            cursor: 'pointer',
            textAlign: 'left',
          }}
        >
          {formatSlotLabel(time)} · Open
        </button>
      ))}
    </div>
  );
}

export function WeekView({
  weekStart,
  postsByDay,
  best,
  slots,
  onOpenPost,
  onSlotClick,
}: {
  weekStart: Date;
  postsByDay: Map<number, DecoratedPost[]>;
  best: boolean;
  slots: string[];
  onOpenPost: (id: string) => void;
  onSlotClick: (dateKey: number, time: string) => void;
}) {
  const todayKey = dateKeyFromDate(new Date());
  const days = Array.from({ length: 7 }, (_, i) => {
    const d = addDays(weekStart, i);
    return {
      date: d,
      dateKey: dateKeyFromDate(d),
      label: weekdayShort(d),
      dayNum: d.getDate(),
      best: BEST[i],
    };
  });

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
      {days.map((day) => {
        const dayPosts = postsByDay.get(day.dateKey) ?? [];
        const occupiedTimes = new Set(dayPosts.map((p) => p.time));
        return (
          <DayColumn
            key={day.dateKey}
            dateKey={day.dateKey}
            label={day.label}
            dayNum={day.dayNum}
            best={day.best}
            showBest={best}
            isToday={day.dateKey === todayKey}
            posts={dayPosts}
            openSlots={openSlotsForDay(slots, occupiedTimes)}
            onOpenPost={onOpenPost}
            onSlotClick={onSlotClick}
          />
        );
      })}
    </div>
  );
}

export default WeekView;
