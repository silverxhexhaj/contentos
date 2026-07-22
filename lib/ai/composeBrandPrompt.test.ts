import { describe, expect, it } from 'vitest';
import { composeBrandPrompt } from './composeBrandPrompt';
import type { GenerateRequest } from './types';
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
    ...overrides,
  };
}

function baseRequest(brand: SeedBusiness): GenerateRequest {
  return {
    prompt: 'Write a post about our new espresso blend',
    businessId: brand.id,
    brand,
    format: 'Single post',
    platforms: ['ig'],
    tone: 'Brand voice',
    language: 'EN',
    ctaStyle: '',
    length: 'Medium',
    objective: 'Engagement',
    audience: 'Brand default',
    creativity: 50,
    model: 'default',
    useProducts: false,
    usePillars: false,
    useOffers: false,
  };
}

describe('composeBrandPrompt — standing instructions + brand context', () => {
  it('includes a STANDING RULES section listing every instruction', () => {
    const brand = baseBrand({
      instructions: ['never use emojis', 'keep hooks to one line'],
    });
    const prompt = composeBrandPrompt(baseRequest(brand));

    expect(prompt).toContain('NON-NEGOTIABLE STANDING RULES');
    expect(prompt).toContain('STANDING RULES');
    expect(prompt).toContain('never use emojis');
    expect(prompt).toContain('keep hooks to one line');
  });

  it('includes a BRAND CONTEXT section with the context notes verbatim', () => {
    const brand = baseBrand({
      contextNotes: 'We only serve wholesale clients.',
    });
    const prompt = composeBrandPrompt(baseRequest(brand));

    expect(prompt).toContain('BRAND CONTEXT');
    expect(prompt).toContain('We only serve wholesale clients.');
  });

  it('omits both sections when neither field is set', () => {
    const brand = baseBrand();
    const prompt = composeBrandPrompt(baseRequest(brand));

    expect(prompt).not.toContain('STANDING RULES');
    expect(prompt).not.toContain('BRAND CONTEXT');
  });

  it('caps standing rules at the first 15 non-empty, trimmed entries', () => {
    const many = Array.from({ length: 20 }, (_, i) => `  rule ${i + 1}  `);
    const brand = baseBrand({ instructions: many });
    const prompt = composeBrandPrompt(baseRequest(brand));

    expect(prompt).toContain('rule 1');
    expect(prompt).toContain('rule 15');
    expect(prompt).not.toContain('rule 16');
    expect(prompt).not.toContain('rule 20');
    // Trimmed, not raw with surrounding whitespace
    expect(prompt).not.toContain('  rule 1  ');
  });
});
