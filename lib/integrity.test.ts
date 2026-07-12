import { describe, expect, it } from 'vitest';
import {
  addDays,
  dateFromKey,
  dateKeyFromDate,
  parseDateKey,
  toDateKey,
} from '@/lib/posts/dates';
import {
  firstBusinessId,
  ideasForBusiness,
  mediaForBusiness,
  postsForBusiness,
  resolveBusinessId,
  resolveTenancy,
} from '@/lib/store/tenancy';
import type { SeedBusiness, SeedIdea, SeedMedia, SeedPost } from '@/lib/seed/types';

function biz(id: string, name = id): SeedBusiness {
  return {
    id,
    name,
    short: id.slice(0, 1).toUpperCase(),
    color: '#000',
    industry: '',
    site: '',
    handle: '',
    caption: '',
    followers: '',
    summary: '',
    mission: '',
    style: '',
    colors: [],
    font: '',
    tones: [],
    aud: [],
    kw: [],
    avoid: [],
    ctas: [],
    tagGroups: [],
    prompts: [],
    pillars: [],
    offers: [],
    accounts: [],
    examples: [],
  };
}

describe('tenancy', () => {
  const businesses = {
    alpha: biz('alpha', 'Alpha'),
    beta: biz('beta', 'Beta'),
  };

  it('resolves preferred business when it still exists', () => {
    expect(resolveBusinessId('beta', businesses)).toBe('beta');
  });

  it('falls back to first alphabetical business when preferred is missing', () => {
    expect(firstBusinessId(businesses)).toBe('alpha');
    expect(resolveBusinessId('gone', businesses)).toBe('alpha');
  });

  it('returns empty tenancy when user has no businesses', () => {
    expect(resolveTenancy('alpha', {})).toEqual({ mode: 'empty' });
  });

  it('scopes posts/ideas/media to one business', () => {
    const posts = [
      { id: '1', biz: 'alpha' },
      { id: '2', biz: 'beta' },
    ] as SeedPost[];
    const ideas = [
      { id: 'i1', biz: 'alpha' },
      { id: 'i2', biz: 'beta' },
    ] as SeedIdea[];
    const media = [
      { id: 'm1', biz: 'alpha' },
      { id: 'm2', biz: 'beta' },
    ] as SeedMedia[];

    expect(postsForBusiness(posts, 'alpha').map((p) => p.id)).toEqual(['1']);
    expect(ideasForBusiness(ideas, 'beta').map((i) => i.id)).toEqual(['i2']);
    expect(mediaForBusiness(media, null)).toEqual([]);
  });
});

describe('post dates', () => {
  it('round-trips YYYYMMDD keys', () => {
    expect(toDateKey(2026, 7, 12)).toBe(20260712);
    expect(parseDateKey(20260712)).toEqual({ year: 2026, month: 7, day: 12 });
  });

  it('adds days across month boundaries without treating keys as day-of-month', () => {
    const start = dateFromKey(20260730);
    const next = dateKeyFromDate(addDays(start, 2));
    expect(next).toBe(20260801);
  });

  it('interprets legacy day-of-month keys as July 2026', () => {
    expect(parseDateKey(10)).toEqual({ year: 2026, month: 7, day: 10 });
  });
});

describe('demo fingerprint matching', () => {
  it('matches exact seed post fingerprints and skips modified status', () => {
    const seed = {
      biz: 'vento',
      pl: 'tt',
      type: 'Reel',
      time: '18:00',
      status: 'draft',
      title: '3 gabime që bëni me espresson',
      camp: '',
    };
    const exact = { ...seed };
    const modified = { ...seed, status: 'scheduled' };

    const matches = (row: typeof seed) =>
      row.biz === seed.biz &&
      row.pl === seed.pl &&
      row.type === seed.type &&
      row.time === seed.time &&
      row.status === seed.status &&
      row.title === seed.title &&
      row.camp === seed.camp;

    expect(matches(exact)).toBe(true);
    expect(matches(modified)).toBe(false);
  });
});
