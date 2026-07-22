// Pure digest builder for the "Morning Brief" ritual. Kept free of side
// effects (no I/O) so it's unit-testable in isolation — the execution layer
// (lib/rituals/run.ts) handles loading posts and sending the email.

import type { SeedPost } from '@/lib/seed/types';
import { dateFromKey, dateKeyFromDate } from '@/lib/posts/dates';
import { escapeHtml, type Digest } from '@/lib/rituals/handlers/weeklyAnalytics';

export type { Digest };

/** A post in `approval` whose scheduled day is this many days (or more) in
 * the past counts as a stale approval — nobody signed off before its slot. */
const STALE_APPROVAL_DAYS = 2;
const MS_PER_DAY = 24 * 60 * 60 * 1000;

function matchesBiz(post: SeedPost, biz: string): boolean {
  return !biz || post.biz === biz;
}

function postLabel(post: SeedPost): string {
  return (post.title || post.caption || 'Untitled').slice(0, 80);
}

/**
 * Today's scheduled posts, drafts awaiting review (`status: 'approval'`),
 * and stale approvals — approval-status posts whose scheduled day is more
 * than `STALE_APPROVAL_DAYS` in the past relative to `now`.
 */
export function buildMorningBrief(posts: SeedPost[], biz: string, now: Date): Digest {
  const todayKey = dateKeyFromDate(now);
  const scoped = posts.filter((p) => matchesBiz(p, biz));

  const todayScheduled = scoped.filter((p) => p.status === 'scheduled' && p.day === todayKey);
  const awaitingReview = scoped.filter((p) => p.status === 'approval');
  const staleApprovals = awaitingReview.filter((p) => {
    const ageDays = Math.floor((now.getTime() - dateFromKey(p.day).getTime()) / MS_PER_DAY);
    return ageDays > STALE_APPROVAL_DAYS;
  });

  const bizLabel = biz || 'all businesses';
  const subject = `Morning brief — ${bizLabel}`;

  const scheduledPhrase = `${todayScheduled.length} post${todayScheduled.length === 1 ? '' : 's'} scheduled today`;
  const reviewPhrase = `${awaitingReview.length} awaiting review`;
  const stalePhrase =
    staleApprovals.length > 0 ? ` (${staleApprovals.length} stale — overdue for approval)` : '';

  const summaryLine =
    todayScheduled.length === 0 && awaitingReview.length === 0
      ? `Nothing scheduled today and nothing awaiting review for ${bizLabel}.`
      : `${scheduledPhrase} for ${bizLabel}; ${reviewPhrase}${stalePhrase}.`;

  const htmlLines: string[] = [
    `<h2>Morning brief — ${escapeHtml(bizLabel)}</h2>`,
    `<p>${scheduledPhrase}.</p>`,
  ];
  if (todayScheduled.length > 0) {
    htmlLines.push(
      `<ul>${todayScheduled
        .map((p) => `<li>${escapeHtml(postLabel(p))} — ${escapeHtml(p.time)} (${escapeHtml(p.pl)})</li>`)
        .join('')}</ul>`
    );
  }
  htmlLines.push(`<p>${reviewPhrase}.</p>`);
  if (staleApprovals.length > 0) {
    htmlLines.push(
      `<p><strong>Heads up:</strong> ${staleApprovals.length} draft(s) have been awaiting approval for ${STALE_APPROVAL_DAYS}+ days.</p>`
    );
  }

  const textLines: string[] = [`Morning brief — ${bizLabel}`, `${scheduledPhrase}.`];
  if (todayScheduled.length > 0) {
    textLines.push(...todayScheduled.map((p) => `- ${postLabel(p)} — ${p.time} (${p.pl})`));
  }
  textLines.push(`${reviewPhrase}.`);
  if (staleApprovals.length > 0) {
    textLines.push(
      `Heads up: ${staleApprovals.length} draft(s) have been awaiting approval for ${STALE_APPROVAL_DAYS}+ days.`
    );
  }

  return {
    subject,
    summaryLine,
    html: htmlLines.join('\n'),
    text: textLines.join('\n'),
  };
}
