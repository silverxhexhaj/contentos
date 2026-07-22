// Ritual execution + persistence layer.
//
// `runEnabledRituals` is the cron entry point: it loads the user's enabled
// rituals (or a single requested type), dispatches each through a
// type → handler map, records a `ritual_run` row per result, and returns the
// runs. `runRepurposeWinners` is the one real handler.

import type { SupabaseClient } from '@supabase/supabase-js';
import { getBusinesses, getPosts, postRowToApp, upsertPost } from '@/lib/db/queries';
import { addDays, dateKeyFromDate } from '@/lib/posts/dates';
import type { SeedPost } from '@/lib/seed/types';
import { adaptCaption } from '@/lib/ai/adaptCaption';
import { hasEmail, sendEmail } from '@/lib/notify/email';
import { isRitualAvailable, ritualDefinition } from '@/lib/rituals/registry';
import { planRepurpose } from '@/lib/rituals/handlers/repurposeWinners';
import { buildWeeklyDigest } from '@/lib/rituals/handlers/weeklyAnalytics';
import { buildMorningBrief } from '@/lib/rituals/handlers/morningBrief';
import {
  insertRitualRun,
  listRituals,
  type RitualRunRecord,
} from '@/lib/rituals/queries';

export interface RitualResult {
  status: 'ok' | 'noop' | 'failed';
  summary: string;
  detail: Record<string, unknown>;
}

export interface RitualHandlerContext {
  supabase: SupabaseClient;
  userId: string;
  /** Configured business slug; '' means account-level (run all businesses). */
  biz: string;
  /** Recipient for best-effort email notifications; absent when unknown (e.g. cron). */
  userEmail?: string;
}

export type RitualHandler = (ctx: RitualHandlerContext) => Promise<RitualResult>;

/**
 * Find each business's top published post and draft an adapted version for a
 * different platform. Account-level ('') runs every business the user owns.
 */
export async function runRepurposeWinners(ctx: RitualHandlerContext): Promise<RitualResult> {
  const { supabase, userId } = ctx;

  const bizList: string[] = ctx.biz
    ? [ctx.biz]
    : (await getBusinesses(supabase)).map((b) => b.slug);

  if (bizList.length === 0) {
    return { status: 'noop', summary: 'No businesses to repurpose for.', detail: {} };
  }

  const allPosts: SeedPost[] = (await getPosts(supabase)).map(postRowToApp);

  const drafts: Array<{ biz: string; postId: string; platform: string; adapted: boolean }> = [];

  for (const biz of bizList) {
    const plan = planRepurpose(allPosts, biz);
    if (!plan) continue;

    const { caption, adapted } = await adaptCaption({
      caption: plan.source.caption ?? '',
      targetPlatform: plan.targetPlatform,
    });

    const draft: SeedPost = {
      id: crypto.randomUUID(),
      biz: plan.source.biz,
      pl: plan.targetPlatform,
      type: plan.source.type,
      day: dateKeyFromDate(new Date()),
      time: '10:00',
      status: 'draft',
      title: `Repurposed: ${(plan.source.title || caption).slice(0, 48)}`,
      camp: 'Repurposed',
      er: '',
      reach: '',
      hook: plan.source.hook,
      caption,
      hashtags: plan.source.hashtags,
      cta: plan.source.cta,
    };

    await upsertPost(supabase, draft, userId);
    drafts.push({ biz, postId: draft.id, platform: plan.targetPlatform, adapted });
  }

  if (drafts.length === 0) {
    return {
      status: 'noop',
      summary: 'No eligible winner to repurpose yet.',
      detail: { businesses: bizList.length },
    };
  }

  const platforms = [...new Set(drafts.map((d) => d.platform))].join(', ');
  return {
    status: 'ok',
    summary:
      drafts.length === 1
        ? `Drafted 1 repurposed post for ${platforms}.`
        : `Drafted ${drafts.length} repurposed posts (${platforms}).`,
    detail: { drafts },
  };
}

/**
 * Weekly digest of what published and what's coming up. Account-level ('')
 * aggregates across every business the user owns. Emails best-effort when
 * `ctx.userEmail` is known and Resend is configured — the `ritual_run` row
 * (via `summary`) is the guaranteed output either way.
 */
export async function runWeeklyAnalytics(ctx: RitualHandlerContext): Promise<RitualResult> {
  const { supabase, biz, userEmail } = ctx;

  const bizList: string[] = biz ? [biz] : (await getBusinesses(supabase)).map((b) => b.slug);
  if (bizList.length === 0) {
    return { status: 'noop', summary: 'No businesses to report on.', detail: {} };
  }

  const posts: SeedPost[] = (await getPosts(supabase)).map(postRowToApp);
  const now = new Date();
  const digest = buildWeeklyDigest(posts, biz, now);

  // Same 7-day-back / 7-day-forward windows buildWeeklyDigest uses internally —
  // "nothing to report" means neither window has anything for this scope.
  const windowStart = dateKeyFromDate(addDays(now, -6));
  const windowEnd = dateKeyFromDate(now);
  const nextStart = dateKeyFromDate(addDays(now, 1));
  const nextEnd = dateKeyFromDate(addDays(now, 7));
  const hasActivity = posts.some((p) => {
    if (biz !== '' && p.biz !== biz) return false;
    if (p.status === 'published' && p.day >= windowStart && p.day <= windowEnd) return true;
    if (p.status === 'scheduled' && p.day >= nextStart && p.day <= nextEnd) return true;
    return false;
  });
  if (!hasActivity) {
    return { status: 'noop', summary: 'Nothing to report this week.', detail: {} };
  }

  let emailed = false;
  if (userEmail && hasEmail()) {
    const result = await sendEmail({
      to: userEmail,
      subject: digest.subject,
      html: digest.html,
      text: digest.text,
    });
    emailed = result.sent;
  }

  return { status: 'ok', summary: digest.summaryLine, detail: { emailed } };
}

/**
 * Today's schedule + pending reviews, every morning. Account-level ('')
 * aggregates across every business the user owns. Emails best-effort when
 * `ctx.userEmail` is known and Resend is configured — the `ritual_run` row
 * (via `summary`) is the guaranteed output either way.
 */
export async function runMorningBrief(ctx: RitualHandlerContext): Promise<RitualResult> {
  const { supabase, biz, userEmail } = ctx;

  const posts: SeedPost[] = (await getPosts(supabase)).map(postRowToApp);
  const now = new Date();
  const digest = buildMorningBrief(posts, biz, now);

  const todayKey = dateKeyFromDate(now);
  const hasActivity = posts.some(
    (p) =>
      (biz === '' || p.biz === biz) &&
      ((p.status === 'scheduled' && p.day === todayKey) || p.status === 'approval')
  );
  if (!hasActivity) {
    return { status: 'noop', summary: 'Nothing to report this morning.', detail: {} };
  }

  let emailed = false;
  if (userEmail && hasEmail()) {
    const result = await sendEmail({
      to: userEmail,
      subject: digest.subject,
      html: digest.html,
      text: digest.text,
    });
    emailed = result.sent;
  }

  return { status: 'ok', summary: digest.summaryLine, detail: { emailed } };
}

export const RITUAL_HANDLERS: Record<string, RitualHandler> = {
  'repurpose-winners': runRepurposeWinners,
  'weekly-analytics': runWeeklyAnalytics,
  'morning-brief': runMorningBrief,
};

export interface RunEnabledOptions {
  /** Run only this ritual type (used by the "Run now" button). */
  type?: string;
  /** Scope to this business slug. */
  biz?: string;
  /** Recipient for best-effort email notifications; threaded into each handler's ctx. */
  userEmail?: string;
  /** Override handlers (test seam). */
  handlers?: Record<string, RitualHandler>;
}

/**
 * Cron / "Run now" entry point. Loads enabled rituals (or the single requested
 * type), dispatches available handlers, logs one `ritual_run` per result, and
 * returns the recorded runs. Unknown or `available:false` types are skipped.
 */
export async function runEnabledRituals(
  supabase: SupabaseClient,
  userId: string,
  opts: RunEnabledOptions = {}
): Promise<RitualRunRecord[]> {
  const handlers = opts.handlers ?? RITUAL_HANDLERS;

  const configs = await listRituals(supabase, userId);

  // Which (type, biz) pairs to run.
  let targets: Array<{ type: string; biz: string }>;
  if (opts.type) {
    const biz = opts.biz ?? configs.find((c) => c.type === opts.type)?.biz ?? '';
    targets = [{ type: opts.type, biz }];
  } else {
    targets = configs
      .filter((c) => c.enabled)
      .filter((c) => !opts.biz || c.biz === opts.biz)
      .map((c) => ({ type: c.type, biz: c.biz }));
  }

  const runs: RitualRunRecord[] = [];

  for (const target of targets) {
    if (!isRitualAvailable(target.type)) continue;
    const handler = handlers[target.type];
    if (!handler) continue;

    let result: RitualResult;
    try {
      result = await handler({ supabase, userId, biz: target.biz, userEmail: opts.userEmail });
    } catch (err) {
      result = {
        status: 'failed',
        summary: `${ritualDefinition(target.type)?.label ?? target.type} failed.`,
        detail: { error: err instanceof Error ? err.message : String(err) },
      };
    }

    const record = await insertRitualRun(supabase, userId, {
      ritualType: target.type,
      biz: target.biz,
      status: result.status,
      summary: result.summary,
      detail: result.detail,
    });
    if (record) runs.push(record);
  }

  return runs;
}
