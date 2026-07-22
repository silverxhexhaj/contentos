import { describe, expect, it } from 'vitest';
import { runEvalFixtures } from './runner';
import { EVAL_BRIEFS } from './fixtures';
import { publishLinkedInPost } from '@/lib/publish/linkedin';

describe('eval runner', () => {
  it('scores every fixture brief', () => {
    const results = runEvalFixtures();
    expect(results).toHaveLength(EVAL_BRIEFS.length);
    for (const r of results) {
      expect(r.average).toBeGreaterThan(0);
      expect(r.score.platformFit).toBeGreaterThanOrEqual(0);
    }
  });
});

describe('linkedin adapter', () => {
  it('rejects empty caption and missing URN without calling the network', async () => {
    const empty = await publishLinkedInPost({
      accessToken: 'tok',
      authorUrn: 'urn:li:person:abc',
      caption: '  ',
    });
    expect(empty.ok).toBe(false);

    const badUrn = await publishLinkedInPost({
      accessToken: 'tok',
      authorUrn: 'person-abc',
      caption: 'Hello',
    });
    expect(badUrn.ok).toBe(false);
    expect(badUrn.error).toMatch(/URN/i);
  });
});
