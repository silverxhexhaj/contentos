// Pure digest builder for the "Weekly Analytics" ritual. Kept free of side
// effects (no I/O) so it's unit-testable in isolation — the execution layer
// (lib/rituals/run.ts) handles loading posts and sending the email.

import type { SeedPost } from '@/lib/seed/types';
import { addDays, dateKeyFromDate } from '@/lib/posts/dates';

export interface Digest {
  subject: string;
  /** One-liner stored on the `ritual_run` row (shown in System Activity). */
  summaryLine: string;
  html: string;
  text: string;
}

/** Below this many posts scheduled for the coming week, flag a scheduling gap. */
const GAP_THRESHOLD = 3;

export function escapeHtml(s: string): string {
  return s
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;');
}

function matchesBiz(post: SeedPost, biz: string): boolean {
  return !biz || post.biz === biz;
}

function postLabel(post: SeedPost): string {
  return (post.title || post.caption || 'Untitled').slice(0, 80);
}

/**
 * Summarize the 7 days ending at `now` for `biz` ('' = all businesses):
 * how many posts published, the top post by numeric `er`, how many are
 * scheduled in the *next* 7 days, and whether that next week looks thin.
 */
export function buildWeeklyDigest(posts: SeedPost[], biz: string, now: Date): Digest {
  const windowStart = dateKeyFromDate(addDays(now, -6));
  const windowEnd = dateKeyFromDate(now);
  const nextStart = dateKeyFromDate(addDays(now, 1));
  const nextEnd = dateKeyFromDate(addDays(now, 7));

  const published = posts.filter(
    (p) =>
      p.status === 'published' &&
      matchesBiz(p, biz) &&
      p.day >= windowStart &&
      p.day <= windowEnd
  );
  const scheduledNextWeek = posts.filter(
    (p) =>
      p.status === 'scheduled' &&
      matchesBiz(p, biz) &&
      p.day >= nextStart &&
      p.day <= nextEnd
  );

  const topPost = published.reduce<SeedPost | null>((best, p) => {
    const er = Number(p.er);
    if (p.er === '' || !Number.isFinite(er)) return best;
    if (!best || er > Number(best.er)) return p;
    return best;
  }, null);

  const hasGap = scheduledNextWeek.length < GAP_THRESHOLD;
  const bizLabel = biz || 'all businesses';
  const subject = `Weekly analytics digest — ${bizLabel}`;

  const postCountPhrase = `${published.length} post${published.length === 1 ? '' : 's'} published this week`;
  const topPhrase = topPost ? ` Top: "${postLabel(topPost)}" (${topPost.er}% ER).` : '';
  const scheduledPhrase = `${scheduledNextWeek.length} scheduled next week${hasGap ? ' — schedule looks thin' : ''}.`;

  const summaryLine =
    published.length === 0
      ? `Nothing published this week for ${bizLabel}. ${scheduledPhrase}`
      : `${postCountPhrase} for ${bizLabel}.${topPhrase} ${scheduledPhrase}`;

  const htmlLines: string[] = [
    `<h2>Weekly analytics — ${escapeHtml(bizLabel)}</h2>`,
    `<p>${postCountPhrase}.</p>`,
  ];
  if (topPost) {
    htmlLines.push(
      `<p>Top post: <strong>${escapeHtml(postLabel(topPost))}</strong> — ${escapeHtml(topPost.er)}% ER on ${escapeHtml(topPost.pl)}.</p>`
    );
  }
  htmlLines.push(`<p>${scheduledNextWeek.length} post(s) scheduled for the next 7 days.</p>`);
  if (hasGap) {
    htmlLines.push(
      `<p><strong>Heads up:</strong> next week's schedule looks thin (fewer than ${GAP_THRESHOLD} posts scheduled).</p>`
    );
  }

  const textLines: string[] = [
    `Weekly analytics — ${bizLabel}`,
    `${postCountPhrase}.`,
  ];
  if (topPost) {
    textLines.push(`Top post: ${postLabel(topPost)} — ${topPost.er}% ER on ${topPost.pl}.`);
  }
  textLines.push(`${scheduledNextWeek.length} post(s) scheduled for the next 7 days.`);
  if (hasGap) {
    textLines.push(
      `Heads up: next week's schedule looks thin (fewer than ${GAP_THRESHOLD} posts scheduled).`
    );
  }

  return {
    subject,
    summaryLine,
    html: htmlLines.join('\n'),
    text: textLines.join('\n'),
  };
}
