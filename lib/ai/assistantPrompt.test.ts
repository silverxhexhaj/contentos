import { describe, expect, it } from 'vitest';
import { brandVoiceBlock, buildAssistantSystemPrompt } from './assistantPrompt';
import type { AssistantContext } from './assistantPrompt';
import type { SeedBusiness } from '@/lib/seed/types';

function baseBrand(overrides: Partial<SeedBusiness> = {}): SeedBusiness {
  return {
    id: 'vento',
    name: 'Vento Caffe',
    short: 'VC',
    color: '#0b7e85',
    industry: 'Coffee',
    site: '',
    handle: '',
    caption: '',
    followers: '',
    summary: '',
    mission: '',
    style: 'Warm, confident, a little playful',
    colors: [],
    font: '',
    tones: ['warm', 'confident'],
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
    ...overrides,
  };
}

function baseCtx(overrides: Partial<AssistantContext> = {}): AssistantContext {
  return {
    instruction: 'make hook 2 punchier',
    caption: 'Our new espresso blend just dropped. Try it this week.',
    ...overrides,
  };
}

describe('buildAssistantSystemPrompt', () => {
  it('includes the brand name and voice', () => {
    const brand = baseBrand();
    const prompt = buildAssistantSystemPrompt(brand, baseCtx());

    expect(prompt).toContain('Vento Caffe');
    expect(prompt).toContain('Warm, confident, a little playful');
  });

  it('includes the user instruction and current caption', () => {
    const brand = baseBrand();
    const ctx = baseCtx({
      instruction: 'tighten the CTA',
      caption: 'Come visit us this weekend for a free tasting.',
    });
    const prompt = buildAssistantSystemPrompt(brand, ctx);

    expect(prompt).toContain('tighten the CTA');
    expect(prompt).toContain('Come visit us this weekend for a free tasting.');
  });

  it('includes hook, platform, and language context when provided', () => {
    const brand = baseBrand();
    const ctx = baseCtx({
      hook: 'Stop scrolling — your morning just got better',
      platform: 'ig',
      language: 'EN',
    });
    const prompt = buildAssistantSystemPrompt(brand, ctx);

    expect(prompt).toContain('Stop scrolling — your morning just got better');
    expect(prompt).toContain('ig');
    expect(prompt).toContain('EN');
  });

  it('omits hook/platform/language lines when not provided', () => {
    const brand = baseBrand();
    const prompt = buildAssistantSystemPrompt(brand, baseCtx());

    expect(prompt).not.toContain('Hook:');
    expect(prompt).not.toContain('Platform:');
    expect(prompt).not.toContain('Language:');
  });

  it('instructs the model to return ONLY JSON with a reply and optional caption', () => {
    const brand = baseBrand();
    const prompt = buildAssistantSystemPrompt(brand, baseCtx());

    expect(prompt).toContain('ONLY JSON');
    expect(prompt).toContain('{"reply": string, "caption"?: string}');
  });

  it('reuses brandVoiceBlock verbatim for the brand-voice section', () => {
    const brand = baseBrand({ kw: ['espresso', 'craft'], avoid: ['discount'] });
    const prompt = buildAssistantSystemPrompt(brand, baseCtx());

    expect(prompt).toContain(brandVoiceBlock(brand));
  });
});

describe('brandVoiceBlock', () => {
  it('includes tones, favored keywords, and words to avoid', () => {
    const brand = baseBrand({
      tones: ['bold', 'playful'],
      kw: ['espresso'],
      avoid: ['cheap'],
    });
    const block = brandVoiceBlock(brand);

    expect(block).toContain('Tones: bold, playful');
    expect(block).toContain('Favor: espresso');
    expect(block).toContain('Never use: cheap');
  });

  it('includes up to two voice examples', () => {
    const brand = baseBrand({
      examples: ['Example one text.', 'Example two text.', 'Example three text.'],
    });
    const block = brandVoiceBlock(brand);

    expect(block).toContain('Example one text.');
    expect(block).toContain('Example two text.');
    expect(block).not.toContain('Example three text.');
  });
});
