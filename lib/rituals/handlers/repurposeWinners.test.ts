import { describe, expect, it } from 'vitest';
import { planRepurpose, PLATFORM_ROTATION } from './repurposeWinners';
import type { SeedPost, PlatformId } from '@/lib/seed/types';

function post(overrides: Partial<SeedPost> = {}): SeedPost {
  return {
    id: crypto.randomUUID(),
    biz: 'vento',
    pl: 'ig',
    type: 'Post',
    day: 20260701,
    time: '10:00',
    status: 'published',
    title: 'A post',
    camp: '',
    er: '3.0',
    reach: '',
    caption: 'A caption that performed well.',
    ...overrides,
  };
}

describe('planRepurpose', () => {
  it('picks the highest-er eligible published post', () => {
    const posts: SeedPost[] = [
      post({ er: '2.1', caption: 'low' }),
      post({ er: '8.4', caption: 'winner' }),
      post({ er: '5.0', caption: 'mid' }),
    ];
    const plan = planRepurpose(posts, 'vento');
    expect(plan?.source.caption).toBe('winner');
  });

  it('skips posts without a caption', () => {
    const posts: SeedPost[] = [
      post({ er: '9.9', caption: undefined }),
      post({ er: '9.9', caption: '' }),
      post({ er: '4.0', caption: 'has caption' }),
    ];
    const plan = planRepurpose(posts, 'vento');
    expect(plan?.source.caption).toBe('has caption');
  });

  it('returns null when there is no eligible winner', () => {
    const posts: SeedPost[] = [
      post({ status: 'draft', caption: 'not published' }),
      post({ status: 'published', caption: undefined }),
      post({ status: 'published', caption: 'x', er: '' }),
      post({ biz: 'other', caption: 'wrong biz' }),
    ];
    expect(planRepurpose(posts, 'vento')).toBeNull();
    expect(planRepurpose([], 'vento')).toBeNull();
  });

  it('only considers posts for the requested business', () => {
    const posts: SeedPost[] = [
      post({ biz: 'vento', er: '3.0', caption: 'vento winner' }),
      post({ biz: 'limited', er: '9.9', caption: 'other biz winner' }),
    ];
    const plan = planRepurpose(posts, 'vento');
    expect(plan?.source.caption).toBe('vento winner');
  });

  it('chooses a target platform different from the source', () => {
    const sourcePl: PlatformId = 'ig';
    const plan = planRepurpose([post({ pl: sourcePl, er: '7.0' })], 'vento');
    expect(plan).not.toBeNull();
    expect(plan?.targetPlatform).not.toBe(sourcePl);
    // First rotation entry that isn't the source platform.
    const expected = PLATFORM_ROTATION.find((p) => p !== sourcePl);
    expect(plan?.targetPlatform).toBe(expected);
  });
});
