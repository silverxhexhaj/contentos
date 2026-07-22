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
import { useActiveBusiness, useActiveBusinessId, useScopedPosts } from '@/lib/store/tenancy';
import { decoratePost, type DecoratedPost } from '@/lib/posts/decorate';
import {
  addDays,
  dateFromKey,
  dateKeyFromDate,
  formatDateLabel,
  formatMonthLabel,
  formatSlotLabel,
  formatWeekRangeLabel,
  parseDateKey,
  sameYearMonth,
  startOfWeekMonday,
} from '@/lib/posts/dates';
import { effectiveSlots, nextOpenSlot } from '@/lib/posts/slots';
import type { PlatformId, SeedPost, StatusId } from '@/lib/seed/types';
import type { PlannedPost, PlanWeekResponse } from '@/app/api/ai/plan-week/route';
import CalendarHeader, { type CalView } from '@/components/calendar/CalendarHeader';
import FilterRow from '@/components/calendar/FilterRow';
import MonthGrid from '@/components/calendar/MonthGrid';
import WeekView from '@/components/calendar/WeekView';
import UnscheduledSidebar from '@/components/calendar/UnscheduledSidebar';
import PlanWeekPreview, {
  type PreviewPost,
} from '@/components/calendar/PlanWeekPreview';

const ON_CAL: StatusId[] = ['scheduled', 'published', 'ready', 'progress', 'approval', 'approved'];
const UNSCHED: StatusId[] = ['draft', 'idea', 'failed'];

function shiftMonth(year: number, month: number, delta: number): { year: number; month: number } {
  const d = new Date(year, month - 1 + delta, 1);
  return { year: d.getFullYear(), month: d.getMonth() + 1 };
}

export default function CalendarPage() {
  const router = useRouter();
  const posts = useScopedPosts();
  const allPosts = usePostsStore((s) => s.posts);
  const updatePost = usePostsStore((s) => s.updatePost);
  const openDrawer = useUiStore((s) => s.openDrawer);
  const loadStudio = useStudioStore((s) => s.loadStudio);
  const showToast = useAppStore((s) => s.showToast);
  const activeBusinessId = useActiveBusinessId();
  const activeBusiness = useActiveBusiness();
  const brandName = useBusinessStore((s) =>
    activeBusinessId ? s.businesses[activeBusinessId]?.name || 'Brand' : 'Brand'
  );
  const slots = useMemo(
    () => effectiveSlots(activeBusiness?.postingSlots),
    [activeBusiness?.postingSlots]
  );

  const now = new Date();
  const [view, setView] = useState<CalView>('month');
  const [cursor, setCursor] = useState(() => ({
    year: now.getFullYear(),
    month: now.getMonth() + 1,
  }));
  const [weekStart, setWeekStart] = useState(() => startOfWeekMonday(now));
  const [calPlats, setCalPlats] = useState<Set<PlatformId>>(new Set());
  const [best, setBest] = useState(false);
  const [planning, setPlanning] = useState(false);
  const [approvingPlan, setApprovingPlan] = useState(false);
  const [planPreview, setPlanPreview] = useState<PreviewPost[] | null>(null);
  const [filterBiz, setFilterBiz] = useState(activeBusinessId);

  if (filterBiz !== activeBusinessId) {
    setFilterBiz(activeBusinessId);
    setCalPlats(new Set());
  }

  const sensors = useSensors(useSensor(PointerSensor, { activationConstraint: { distance: 4 } }));

  const { onCalByDay, weekByDay, unsched, onCalCount } = useMemo(() => {
    const pass = (pl: PlatformId) => calPlats.size === 0 || calPlats.has(pl);
    const filtered = posts.filter((p) => pass(p.pl));
    const onCal = filtered.filter((p) => ON_CAL.includes(p.status)).map(decoratePost);
    const unscheduled = filtered.filter((p) => UNSCHED.includes(p.status)).map(decoratePost);

    const byDay = new Map<number, DecoratedPost[]>();
    for (const p of onCal) {
      const key = dateKeyFromDate(dateFromKey(p.day));
      const arr = byDay.get(key) ?? [];
      arr.push({ ...p, day: key });
      byDay.set(key, arr);
    }
    for (const arr of byDay.values()) arr.sort((a, b) => (a.time < b.time ? -1 : 1));

    const monthMap = new Map<number, DecoratedPost[]>();
    for (const [key, arr] of byDay) {
      if (sameYearMonth(key, cursor.year, cursor.month)) monthMap.set(key, arr);
    }

    const week = new Map<number, DecoratedPost[]>();
    for (let i = 0; i < 7; i++) {
      const key = dateKeyFromDate(addDays(weekStart, i));
      week.set(key, byDay.get(key) ?? []);
    }

    return {
      onCalByDay: monthMap,
      weekByDay: week,
      unsched: unscheduled,
      onCalCount: onCal.length,
    };
  }, [posts, calPlats, cursor.year, cursor.month, weekStart]);

  const headerLabel =
    view === 'month'
      ? formatMonthLabel(cursor.year, cursor.month)
      : formatWeekRangeLabel(weekStart);

  const togglePlat = (id: PlatformId) =>
    setCalPlats((prev) => {
      const next = new Set(prev);
      if (next.has(id)) next.delete(id);
      else next.add(id);
      return next;
    });

  const goToday = () => {
    const t = new Date();
    setCursor({ year: t.getFullYear(), month: t.getMonth() + 1 });
    setWeekStart(startOfWeekMonday(t));
  };

  const goPrev = () => {
    if (view === 'month') setCursor((c) => shiftMonth(c.year, c.month, -1));
    else setWeekStart((w) => addDays(w, -7));
  };

  const goNext = () => {
    if (view === 'month') setCursor((c) => shiftMonth(c.year, c.month, 1));
    else setWeekStart((w) => addDays(w, 7));
  };

  const newPost = (dateKey?: number, time?: string) => {
    if (!activeBusinessId) {
      showToast('Create a business first');
      return;
    }
    loadStudio({ biz: activeBusinessId });
    if (dateKey) {
      const when = time ? `${formatDateLabel(dateKey)} at ${formatSlotLabel(time)}` : formatDateLabel(dateKey);
      showToast(`New post for ${when} — describe it and generate`);
    }
    router.push('/create');
  };

  const onSlotClick = (dateKey: number, time: string) => newPost(dateKey, time);

  const queuePost = async (postId: string) => {
    if (!activeBusinessId || !activeBusiness) {
      showToast('Select a business first');
      return;
    }

    const occupiedByDay = new Map<number, Set<string>>();
    for (const p of posts) {
      if (!ON_CAL.includes(p.status)) continue;
      const key = dateKeyFromDate(dateFromKey(p.day));
      const set = occupiedByDay.get(key) ?? new Set<string>();
      set.add(p.time);
      occupiedByDay.set(key, set);
    }

    const slot = nextOpenSlot(slots, occupiedByDay, dateKeyFromDate(new Date()));
    if (!slot) {
      showToast('No open slots in the next 30 days — add posting times in Brand Settings');
      return;
    }

    try {
      await updatePost(postId, { day: slot.day, time: slot.time, status: 'scheduled' });
      showToast(`Queued for ${formatDateLabel(slot.day)} at ${formatSlotLabel(slot.time)}`);
      const slotDate = dateFromKey(slot.day);
      setWeekStart(startOfWeekMonday(slotDate));
      setCursor({ year: slotDate.getFullYear(), month: slotDate.getMonth() + 1 });
      setView('week');
    } catch {
      showToast('Could not queue this post — try again');
    }
  };

  const planWeek = async () => {
    if (planning) return;
    const targetBiz = activeBusinessId;
    if (!targetBiz) {
      showToast('Select a business first');
      return;
    }
    const brand = useBusinessStore.getState().businesses[targetBiz];
    if (!brand) {
      showToast('Business not found');
      return;
    }

    const tomorrow = addDays(new Date(), 1);
    const weekEnd = addDays(tomorrow, 6);
    const startKey = dateKeyFromDate(tomorrow);
    const endKey = dateKeyFromDate(weekEnd);
    const existingPlanned = posts.filter((p) => {
      if (!['ready', 'scheduled', 'draft'].includes(p.status)) return false;
      const key = dateKeyFromDate(dateFromKey(p.day));
      return key >= startKey && key <= endKey;
    });
    if (existingPlanned.length >= 3) {
      const ok = window.confirm(
        `There are already ${existingPlanned.length} posts in the next week for ${brand.name}. Plan another week anyway?`
      );
      if (!ok) return;
    }

    const focus =
      window.prompt('Optional focus for this week (e.g. “July roast drop”, leave blank for none):') ??
      undefined;

    setPlanning(true);
    try {
      const res = await fetch('/api/ai/plan-week', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({
          businessId: targetBiz,
          focus: focus?.trim() || undefined,
          language: brand.style?.includes('Albanian') || brand.style?.includes('Shqip') ? 'sq' : undefined,
        }),
      });
      if (!res.ok) throw new Error('failed');
      const data = (await res.json()) as PlanWeekResponse;
      if (data.error === 'unavailable') {
        showToast('AI planning is off — add an Anthropic API key to enable it');
        return;
      }
      if (data.error || !data.posts.length) throw new Error('failed');

      setPlanPreview(
        (data.posts as PlannedPost[]).map((p) => ({
          ...p,
          included: true,
        }))
      );
      showToast(`Preview ready — review ${data.posts.length} posts before adding`);
    } catch {
      showToast('Could not plan the week — try again');
    } finally {
      setPlanning(false);
    }
  };

  const approvePlan = async () => {
    if (!planPreview || approvingPlan) return;
    const targetBiz = activeBusinessId;
    if (!targetBiz) return;
    const brand = useBusinessStore.getState().businesses[targetBiz];
    if (!brand) return;

    const tomorrow = addDays(new Date(), 1);
    const selected = planPreview.filter((p) => p.included);
    if (!selected.length) return;

    setApprovingPlan(true);
    try {
      const addPost = usePostsStore.getState().addPost;
      for (const p of selected) {
        const scheduled = addDays(tomorrow, Math.max(0, Math.min(6, p.dayOffset ?? 0)));
        const post: SeedPost = {
          id: `p_${Math.random().toString(36).slice(2, 10)}`,
          biz: targetBiz,
          pl: (['ig', 'li', 'x', 'tt', 'fb', 'yt'].includes(p.platform) ? p.platform : 'ig') as PlatformId,
          type: p.type || 'Post',
          day: dateKeyFromDate(scheduled),
          time: /^\d{2}:\d{2}$/.test(p.time) ? p.time : '10:00',
          status: 'ready',
          title: p.title || (p.caption.split('\n')[0] || '').slice(0, 64),
          camp: p.pillar?.trim() || '',
          er: '',
          reach: '',
          hook: p.hook || undefined,
          caption: p.caption || undefined,
          hashtags: p.hashtags?.length ? p.hashtags : undefined,
          cta: p.cta || undefined,
        };
        await addPost(post);
      }

      setWeekStart(startOfWeekMonday(tomorrow));
      setCursor({ year: tomorrow.getFullYear(), month: tomorrow.getMonth() + 1 });
      setView('week');
      setPlanPreview(null);
      showToast(`Added ${selected.length} posts for ${brand.name}`);
    } catch {
      showToast('Could not add planned posts');
    } finally {
      setApprovingPlan(false);
    }
  };

  const onDragEnd = (e: DragEndEvent) => {
    const day = e.over?.data.current?.day as number | undefined;
    if (day == null) return;
    const postId = e.active.data.current?.postId as string | undefined;
    const wasUnscheduled = e.active.data.current?.wasUnscheduled as boolean | undefined;
    if (!postId) return;
    const current = allPosts.find((p) => p.id === postId);
    if (!current) return;
    const currentKey = dateKeyFromDate(dateFromKey(current.day));
    if (currentKey === day && !wasUnscheduled) return;
    void updatePost(postId, { day, status: wasUnscheduled ? 'scheduled' : current.status });
    showToast(`${wasUnscheduled ? 'Scheduled for' : 'Moved to'} ${formatDateLabel(day)}`);
  };

  return (
    <div style={{ display: 'flex', flexDirection: 'column', height: '100%', minHeight: 0 }}>
      <div style={{ padding: '20px 28px 12px' }}>
        <h1 style={{ fontSize: 18, fontWeight: 600, letterSpacing: '-0.015em' }}>Calendar</h1>
      </div>

      <CalendarHeader
        view={view}
        onViewChange={(v) => {
          setView(v);
          if (v === 'week') {
            const mid = new Date(
              cursor.year,
              cursor.month - 1,
              Math.min(15, parseDateKey(dateKeyFromDate(now)).day)
            );
            setWeekStart(startOfWeekMonday(mid));
          }
        }}
        label={headerLabel}
        best={best}
        onToggleBest={() => setBest((b) => !b)}
        onPrev={goPrev}
        onNext={goNext}
        onToday={goToday}
        onNewPost={() => newPost()}
        onPlanWeek={planWeek}
        planning={planning}
      />

      <FilterRow
        calPlats={calPlats}
        onTogglePlat={togglePlat}
        onCal={onCalCount}
        unsched={unsched.length}
      />

      <DndContext sensors={sensors} collisionDetection={pointerWithin} onDragEnd={onDragEnd}>
        <div style={{ flex: 1, minHeight: 0, display: 'flex' }}>
          <div style={{ flex: 1, minWidth: 0, padding: '0 20px 20px 28px' }}>
            {view === 'month' ? (
              <MonthGrid
                year={cursor.year}
                month={cursor.month}
                postsByDay={onCalByDay}
                onOpenPost={openDrawer}
                onEmptyClick={newPost}
              />
            ) : (
              <WeekView
                weekStart={weekStart}
                postsByDay={weekByDay}
                best={best}
                slots={slots}
                onOpenPost={openDrawer}
                onSlotClick={onSlotClick}
              />
            )}
          </div>
          <UnscheduledSidebar
            posts={unsched}
            onOpenPost={openDrawer}
            onNewDraft={() => newPost()}
            onQueue={(id) => void queuePost(id)}
          />
        </div>
      </DndContext>

      {planPreview ? (
        <PlanWeekPreview
          posts={planPreview}
          brandName={brandName}
          busy={approvingPlan}
          onChange={setPlanPreview}
          onCancel={() => setPlanPreview(null)}
          onApprove={() => void approvePlan()}
        />
      ) : null}
    </div>
  );
}
