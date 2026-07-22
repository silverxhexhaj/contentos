// Wiring tests for the digest-backed handlers (runWeeklyAnalytics,
// runMorningBrief): noop conditions, the guaranteed in-app summary, and
// best-effort email gating. The digest content itself is covered by
// weeklyAnalytics.test.ts / morningBrief.test.ts.

import { describe, expect, it, vi, beforeEach } from 'vitest';
import type { SupabaseClient } from '@supabase/supabase-js';
import { runWeeklyAnalytics, runMorningBrief, type RitualHandlerContext } from '@/lib/rituals/run';
import * as dbQueries from '@/lib/db/queries';
import * as email from '@/lib/notify/email';
import { dateKeyFromDate, addDays } from '@/lib/posts/dates';

vi.mock('@/lib/db/queries', async (importOriginal) => {
  const actual = await importOriginal<typeof import('@/lib/db/queries')>();
  return {
    ...actual,
    getBusinesses: vi.fn(),
    getPosts: vi.fn(),
  };
});

vi.mock('@/lib/notify/email', () => ({
  hasEmail: vi.fn(),
  sendEmail: vi.fn(),
}));

const mockedGetBusinesses = vi.mocked(dbQueries.getBusinesses);
const mockedGetPosts = vi.mocked(dbQueries.getPosts);
const mockedHasEmail = vi.mocked(email.hasEmail);
const mockedSendEmail = vi.mocked(email.sendEmail);

const supabase = {} as SupabaseClient;
const NOW_KEY = dateKeyFromDate(new Date());

function dbPost(overrides: Record<string, unknown> = {}) {
  return {
    id: crypto.randomUUID(),
    biz: 'vento',
    pl: 'ig',
    type: 'Post',
    day: NOW_KEY,
    time: '10:00',
    status: 'published',
    title: 'A post',
    camp: '',
    er: '',
    reach: '',
    hook: null,
    caption: null,
    hashtags: [],
    cta: null,
    imageUrl: null,
    feedback: null,
    packageId: null,
    packageItemId: null,
    ...overrides,
  };
}

function ctx(overrides: Partial<RitualHandlerContext> = {}): RitualHandlerContext {
  return { supabase, userId: 'user-1', biz: 'vento', ...overrides };
}

beforeEach(() => {
  vi.clearAllMocks();
  mockedHasEmail.mockReturnValue(false);
  mockedSendEmail.mockResolvedValue({ sent: false, skipped: true });
});

describe('runWeeklyAnalytics', () => {
  it('is a noop when there are no businesses to report on', async () => {
    mockedGetBusinesses.mockResolvedValue([]);
    mockedGetPosts.mockResolvedValue([]);

    const result = await runWeeklyAnalytics(ctx({ biz: '' }));

    expect(result.status).toBe('noop');
    expect(mockedGetPosts).not.toHaveBeenCalled();
  });

  it('is a noop when nothing published this week and nothing scheduled next week', async () => {
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'published', day: dateKeyFromDate(addDays(new Date(), -30)) })] as never);

    const result = await runWeeklyAnalytics(ctx());

    expect(result.status).toBe('noop');
    expect(result.summary).toBe('Nothing to report this week.');
  });

  it('returns ok with the digest summary when there is activity', async () => {
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'published', day: NOW_KEY, er: '4.0' })] as never);

    const result = await runWeeklyAnalytics(ctx());

    expect(result.status).toBe('ok');
    expect(result.summary).toContain('published this week');
  });

  it('does not email when userEmail is absent, even if hasEmail() is true', async () => {
    mockedHasEmail.mockReturnValue(true);
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'published', day: NOW_KEY, er: '4.0' })] as never);

    const result = await runWeeklyAnalytics(ctx({ userEmail: undefined }));

    expect(mockedSendEmail).not.toHaveBeenCalled();
    expect(result.detail).toEqual({ emailed: false });
  });

  it('does not email when hasEmail() is false, even with a userEmail', async () => {
    mockedHasEmail.mockReturnValue(false);
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'published', day: NOW_KEY, er: '4.0' })] as never);

    const result = await runWeeklyAnalytics(ctx({ userEmail: 'user@example.com' }));

    expect(mockedSendEmail).not.toHaveBeenCalled();
    expect(result.detail).toEqual({ emailed: false });
  });

  it('emails best-effort when userEmail is set and hasEmail() is true', async () => {
    mockedHasEmail.mockReturnValue(true);
    mockedSendEmail.mockResolvedValue({ sent: true });
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'published', day: NOW_KEY, er: '4.0' })] as never);

    const result = await runWeeklyAnalytics(ctx({ userEmail: 'user@example.com' }));

    expect(mockedSendEmail).toHaveBeenCalledTimes(1);
    expect(mockedSendEmail).toHaveBeenCalledWith(
      expect.objectContaining({ to: 'user@example.com' })
    );
    expect(result.detail).toEqual({ emailed: true });
  });

  it('is still ok (guaranteed in-app summary) when sendEmail fails', async () => {
    mockedHasEmail.mockReturnValue(true);
    mockedSendEmail.mockResolvedValue({ sent: false, error: 'boom' });
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'published', day: NOW_KEY, er: '4.0' })] as never);

    const result = await runWeeklyAnalytics(ctx({ userEmail: 'user@example.com' }));

    expect(result.status).toBe('ok');
    expect(result.detail).toEqual({ emailed: false });
  });
});

describe('runMorningBrief', () => {
  it('is a noop when nothing is scheduled today and nothing awaits review', async () => {
    mockedGetPosts.mockResolvedValue([
      dbPost({ status: 'scheduled', day: dateKeyFromDate(addDays(new Date(), 1)) }),
    ] as never);

    const result = await runMorningBrief(ctx());

    expect(result.status).toBe('noop');
    expect(result.summary).toBe('Nothing to report this morning.');
  });

  it('returns ok with the digest summary when there is activity', async () => {
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'scheduled', day: NOW_KEY })] as never);

    const result = await runMorningBrief(ctx());

    expect(result.status).toBe('ok');
    expect(result.summary).toContain('scheduled today');
  });

  it('emails best-effort when userEmail is set and hasEmail() is true', async () => {
    mockedHasEmail.mockReturnValue(true);
    mockedSendEmail.mockResolvedValue({ sent: true });
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'approval', day: NOW_KEY })] as never);

    const result = await runMorningBrief(ctx({ userEmail: 'user@example.com' }));

    expect(mockedSendEmail).toHaveBeenCalledTimes(1);
    expect(result.detail).toEqual({ emailed: true });
  });

  it('skips email when unconfigured, still returns ok', async () => {
    mockedGetPosts.mockResolvedValue([dbPost({ status: 'approval', day: NOW_KEY })] as never);

    const result = await runMorningBrief(ctx({ userEmail: 'user@example.com' }));

    expect(mockedSendEmail).not.toHaveBeenCalled();
    expect(result.status).toBe('ok');
    expect(result.detail).toEqual({ emailed: false });
  });
});
