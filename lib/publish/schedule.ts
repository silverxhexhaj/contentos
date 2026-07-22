import { parseDateKey } from '@/lib/posts/dates';
import type { SeedPost } from '@/lib/seed/types';

/**
 * Pure "is this scheduled post due" logic, shared by the cron publish worker
 * and (indirectly) anything that needs to reason about the publish queue.
 *
 * `day` is `YYYYMMDD` (legacy rows may be a bare day-of-month <=31, read as
 * the seeded July 2026 — see `lib/posts/dates.ts#parseDateKey`). `time` is a
 * 24h `"HH:MM"` string. The calendar is UTC, so the due instant is built with
 * `Date.UTC` — never the local-timezone `Date` constructor.
 */

/** True when a scheduled post's UTC day+time is at or before `now`. */
export function isPostDue(post: Pick<SeedPost, 'day' | 'time' | 'status'>, now: Date): boolean {
  if (post.status !== 'scheduled') return false;

  const { year, month, day } = parseDateKey(post.day);
  const [hoursRaw, minutesRaw] = (post.time || '').split(':');
  const hours = Number(hoursRaw);
  const minutes = Number(minutesRaw);

  const scheduledAt = Date.UTC(
    year,
    month - 1,
    day,
    Number.isFinite(hours) ? hours : 0,
    Number.isFinite(minutes) ? minutes : 0,
    0,
    0
  );

  return scheduledAt <= now.getTime();
}

/** Filter a list to scheduled posts that are due at `now`. */
export function duePosts<T extends Pick<SeedPost, 'day' | 'time' | 'status' | 'id'>>(
  posts: T[],
  now: Date
): T[] {
  return posts.filter((post) => isPostDue(post, now));
}
