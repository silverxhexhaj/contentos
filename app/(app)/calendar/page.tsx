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
import { useBusinessStore } from '@/lib/store/businessStore';
import { decoratePost, type DecoratedPost } from '@/lib/posts/decorate';
import type { BizId, PlatformId, SeedPost, StatusId } from '@/lib/seed/types';
import type { PlannedPost, PlanWeekResponse } from '@/app/api/ai/plan-week/route';
import CalendarHeader, { type CalView } from '@/components/calendar/CalendarHeader';
import FilterRow from '@/components/calendar/FilterRow';
import MonthGrid from '@/components/calendar/MonthGrid';
import WeekView from '@/components/calendar/WeekView';
import UnscheduledSidebar from '@/components/calendar/UnscheduledSidebar';

const ON_CAL: StatusId[] = ['scheduled', 'published', 'ready', 'progress', 'approval', 'approved'];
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
  const [planning, setPlanning] = useState(false);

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

  const planWeek = async () => {
    if (planning) return;

    // Plan for a specific business: the calendar filter wins, then the
    // global workspace; 'all' can't be planned in one voice.
    const workspace = useAppStore.getState().workspace;
    const targetBiz = calBiz !== 'all' ? calBiz : workspace !== 'all' ? workspace : null;
    if (!targetBiz) {
      showToast('Filter to one business first — the plan is written in its voice');
      return;
    }
    const brand = useBusinessStore.getState().businesses[targetBiz];
    if (!brand) {
      showToast('Business not found');
      return;
    }

    setPlanning(true);
    try {
      const res = await fetch('/api/ai/plan-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ businessId: targetBiz, brand }),
      });
      if (!res.ok) throw new Error('failed');
      const data = (await res.json()) as PlanWeekResponse;
      if (data.error === 'unavailable') {
        showToast('AI planning is off — add an Anthropic API key to enable it');
        return;
      }
      if (data.error || !data.posts.length) throw new Error('failed');

      const now = new Date();
      const daysInMonth = new Date(now.getFullYear(), now.getMonth() + 1, 0).getDate();
      const addPost = usePostsStore.getState().addPost;

      for (const p of data.posts as PlannedPost[]) {
        const day = Math.min(now.getDate() + 1 + (p.dayOffset ?? 0), daysInMonth);
        const post: SeedPost = {
          id: `p_${Math.random().toString(36).slice(2, 10)}`,
          biz: targetBiz,
          pl: (['ig', 'li', 'x', 'tt', 'fb', 'yt'].includes(p.platform) ? p.platform : 'ig') as PlatformId,
          type: p.type || 'Post',
          day,
          time: /^\d{2}:\d{2}$/.test(p.time) ? p.time : '10:00',
          status: 'ready',
          title: p.title || (p.caption.split('\n')[0] || '').slice(0, 64),
          camp: '',
          er: '',
          reach: '',
          hook: p.hook || undefined,
          caption: p.caption || undefined,
          hashtags: p.hashtags?.length ? p.hashtags : undefined,
          cta: p.cta || undefined,
        };
        addPost(post);
      }
      showToast(`Planned ${data.posts.length} posts for ${brand.name} — review them on the calendar`);
    } catch {
      showToast('Could not plan the week — try again');
    } finally {
      setPlanning(false);
    }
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
        onPlanWeek={planWeek}
        planning={planning}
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
