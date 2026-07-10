'use client';

import { useMemo, useState } from 'react';
import { useRouter } from 'next/navigation';
import {
  DndContext,
  PointerSensor,
  useSensor,
  useSensors,
  pointerWithin,
  type DragEndEvent,
} from '@dnd-kit/core';
import { usePostsStore } from '@/lib/store/postsStore';
import { useUiStore } from '@/lib/store/uiStore';
import { useStudioStore } from '@/lib/store/studioStore';
import { useAppStore } from '@/lib/store/appStore';
import { decoratePost, type DecoratedPost } from '@/lib/posts/decorate';
import type { BizId, PlatformId, StatusId } from '@/lib/seed/types';
import CalendarHeader, { type CalView } from '@/components/calendar/CalendarHeader';
import FilterRow from '@/components/calendar/FilterRow';
import MonthGrid from '@/components/calendar/MonthGrid';
import WeekView from '@/components/calendar/WeekView';
import UnscheduledSidebar from '@/components/calendar/UnscheduledSidebar';

const ON_CAL: StatusId[] = ['scheduled', 'published', 'ready', 'progress'];
const UNSCHED: StatusId[] = ['draft', 'idea', 'failed'];

export default function CalendarPage() {
  const router = useRouter();
  const posts = usePostsStore((s) => s.posts);
  const updatePost = usePostsStore((s) => s.updatePost);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const showToast = useAppStore((s) => s.showToast);

  const [view, setView] = useState<CalView>('month');
  const [calBiz, setCalBiz] = useState<BizId | 'all'>('all');
  const [calPlats, setCalPlats] = useState<Set<PlatformId>>(new Set());
  const [best, setBest] = useState(false);

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const { onCalByDay, weekByDay, unsched, onCalCount } = useMemo(() => {
    const pass = (biz: BizId, pl: PlatformId) =>
      (calBiz === 'all' || biz === calBiz) && (calPlats.size === 0 || calPlats.has(pl));

    const filtered = posts.filter((p) => pass(p.biz, p.pl));
    const onCal = filtered.filter((p) => ON_CAL.includes(p.status)).map(decoratePost);
    const unscheduled = filtered.filter((p) => UNSCHED.includes(p.status)).map(decoratePost);

    const byDay = new Map<number, DecoratedPost[]>();
    for (const p of onCal) {
      const arr = byDay.get(p.day) ?? [];
      arr.push(p);
      byDay.set(p.day, arr);
    }
    for (const arr of byDay.values()) arr.sort((a, b) => (a.time < b.time ? -1 : 1));

    const week = new Map<number, DecoratedPost[]>();
    for (let d = 6; d <= 12; d++) week.set(d, byDay.get(d) ?? []);

    return { onCalByDay: byDay, weekByDay: week, unsched: unscheduled, onCalCount: onCal.length };
  }, [posts, calBiz, calPlats]);

  const togglePlat = (id: PlatformId) =>
    setCalPlats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const newPost = (day?: number) => {
    loadStudio({});
    if (day) showToast(`New post for Jul ${day} — describe it and generate`);
    router.push('/create');
  };

  const onDragEnd = (e: DragEndEvent) => {
    const day = e.over?.data.current?.day as number | undefined;
    if (day == null) return;
    const postId = e.active.data.current?.postId as string | undefined;
    const wasUnscheduled = e.active.data.current?.wasUnscheduled as boolean | undefined;
    if (!postId) return;
    const current = posts.find((p) => p.id === postId);
    if (!current) return;
    if (current.day === day && !wasUnscheduled) return;
    updatePost(postId, { day, status: wasUnscheduled ? 'scheduled' : current.status });
    showToast(`${wasUnscheduled ? 'Scheduled for' : 'Moved to'} Jul ${day}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ padding: '20px 28px 12px' }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Calendar</h1>
      </div>

      <CalendarHeader
        view={view}
        onViewChange={setView}
        best={best}
        onToggleBest={() => setBest((b) => !b)}
        onPrev={() => showToast('Prototype data covers July 2026')}
        onNext={() => showToast('Prototype data covers July 2026')}
        onNewPost={() => newPost()}
      />

      <FilterRow
        calBiz={calBiz}
        onBizChange={setCalBiz}
        calPlats={calPlats}
        onTogglePlat={togglePlat}
        onCal={onCalCount}
        unsched={unsched.length}
      />

      <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
        <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <div style={{ flex: 1, minWidth: 0, padding: '0 20px 20px 28px' }}>
            {view === 'month' ? (
              <MonthGrid postsByDay={onCalByDay} onOpenPost={openDrawer} onEmptyClick={newPost} />
            ) : (
              <WeekView postsByDay={weekByDay} best={best} onOpenPost={openDrawer} />
            )}
          </div>
          <UnscheduledSidebar posts={unsched} onOpenPost={openDrawer} onNewDraft={() => newPost()} />
        </div>
      </DndContext>
    </div>
  );
}
