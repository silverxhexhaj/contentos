import { describe, expect, it } from 'vitest';
import { normalizeStructuredGenerate, slidesFromCaption, platformCharLimit } from '@/lib/packages/structured';
import { scoreHeuristic, rubricTotal, EVAL_BRIEFS } from '@/lib/ai/eval/fixtures';
import { buildZip } from '@/lib/export/zip';
import { packageStatusToPostStatus } from '@/lib/packages/types';

describe('structured generate normalization', () => {
  it('accepts a valid package payload', () => {
    const result = normalizeStructuredGenerate({
      hooks: ['H1', 'H2', 'H3'],
      captions: { v1: 'A', v2: 'B', v3: 'C' },
      hashtags: ['#a'],
      cta: 'Comment below',
      slides: [{ headline: 'Cover', body: 'Hook' }],
      variants: [{ platform: 'ig', caption: 'A', hook: 'H1', hashtags: ['#a'], cta: 'Go' }],
    });
    expect(result).not.toBeNull();
    expect(result?.slides?.[0].headline).toBe('Cover');
    expect(result?.variants?.[0].platform).toBe('ig');
  });

  it('rejects missing hooks', () => {
    expect(
      normalizeStructuredGenerate({
        hooks: ['only one'],
        captions: { v1: 'A', v2: 'B', v3: 'C' },
        hashtags: [],
        cta: 'x',
      })
    ).toBeNull();
  });
});

describe('slidesFromCaption', () => {
  it('splits paragraphs into slides', () => {
    const slides = slidesFromCaption('One\n\nTwo\n\nThree');
    expect(slides.length).toBe(3);
  });
});

describe('platformCharLimit', () => {
  it('enforces X limit', () => {
    expect(platformCharLimit('x')).toBe(280);
  });

  it('enforces LinkedIn limit', () => {
    expect(platformCharLimit('li')).toBe(3000);
  });

  it('enforces Instagram limit', () => {
    expect(platformCharLimit('ig')).toBe(2200);
  });

  it('enforces TikTok limit', () => {
    expect(platformCharLimit('tt')).toBe(2200);
  });

  it('enforces Facebook limit', () => {
    expect(platformCharLimit('fb')).toBe(63206);
  });

  it('enforces YouTube Shorts title limit', () => {
    expect(platformCharLimit('yt')).toBe(100);
  });

  it('returns null for an unknown platform', () => {
    expect(platformCharLimit('unknown')).toBeNull();
  });
});

describe('eval fixtures', () => {
  it('scores multi-platform variants higher for platform fit', () => {
    const low = scoreHeuristic({
      hooks: ['a', 'b', 'c'],
      captions: { v1: 'long enough caption here', v2: 'second', v3: 'third' },
      platforms: ['ig', 'li'],
      variants: [],
    });
    const high = scoreHeuristic({
      hooks: ['a', 'b', 'c'],
      captions: { v1: 'long enough caption here', v2: 'second', v3: 'third' },
      platforms: ['ig', 'li'],
      variants: [
        { platform: 'ig', caption: 'ig' },
        { platform: 'li', caption: 'li' },
      ],
    });
    expect(high.platformFit).toBeGreaterThan(low.platformFit);
    expect(rubricTotal(high)).toBeGreaterThan(0);
    expect(EVAL_BRIEFS.length).toBeGreaterThanOrEqual(5);
  });
});

describe('zip export', () => {
  it('builds a non-empty archive', () => {
    const zip = buildZip([
      { name: 'manifest.json', data: '{"ok":true}' },
      { name: 'captions.md', data: '# hello' },
    ]);
    expect(zip.byteLength).toBeGreaterThan(50);
    // local file header signature
    expect(zip[0]).toBe(0x50);
    expect(zip[1]).toBe(0x4b);
  });
});

describe('package status mapping', () => {
  it('maps approval states', () => {
    expect(packageStatusToPostStatus('approval')).toBe('approval');
    expect(packageStatusToPostStatus('exported')).toBe('ready');
  });
});
