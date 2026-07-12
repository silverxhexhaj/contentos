// Shared AI request/response contract for the Create Studio.

import type { SeedBusiness } from '@/lib/seed/types';

export interface GenerateRequest {
  prompt: string;
  businessId: string;
  /** Optional edited brand context (e.g. from Brand Settings); overrides the seed lookup when present. */
  brand?: SeedBusiness;
  format: string; // 'Social post' | 'Carousel' | 'Story' | 'Short video' | 'LinkedIn post' | 'X thread'
  platforms: string[]; // ids: 'ig'|'li'|'x'|'tt'|'fb'|'yt'
  tone: string;
  language: string; // 'SQ' | 'EN' | 'SQ + EN'
  ctaStyle: string;
  length: string; // 'Short' | 'Medium' | 'Long'
  objective: string;
  audience: string;
  creativity: number; // 0-100
  model: string; // UI label, e.g. 'Claude Sonnet 4.5'
  useProducts: boolean;
  usePillars: boolean;
  useOffers: boolean;
}

export interface GenerateResponse {
  hooks: string[]; // exactly 3
  captions: { v1: string; v2: string; v3: string };
  hashtags: string[];
  cta: string;
}

/** Truthful error returned when an AI route cannot produce a model result. */
export interface AiErrorResponse {
  error: 'unavailable' | 'failed';
}

export type TransformKind =
  | 'rewrite'
  | 'shorten'
  | 'expand'
  | 'bold'
  | 'translate'
  | 'improveCta'
  | 'hashtags';

export interface TransformRequest {
  caption: string;
  kind: TransformKind;
  businessId: string;
  language: string;
}

export interface TransformResponse {
  caption: string;
}

export interface GenerateImageRequest {
  businessId: string;
  brand?: SeedBusiness;
  ratio: string; // '1:1' | '4:5' | '9:16'
  hook?: string;
  caption?: string;
  prompt?: string;
  format?: string;
}

export interface GenerateImageResponse {
  /** Base64-encoded image data (no data: prefix). */
  imageBase64: string;
  mimeType: string;
}

export interface GenerateImageErrorResponse {
  /**
   * 'unavailable' — no key / daily budget spent.
   * 'quota' — provider quota/billing limit (e.g. Gemini free tier has no image quota).
   * 'failed' — any other generation error.
   */
  error: 'unavailable' | 'quota' | 'failed';
}

// ---- Smart brand autofill (Brand Settings + new-business setup) ----

export interface BrandAutofillRequest {
  name: string;
  industry: string;
  /** Business website — fetched server-side to ground the profile when present. */
  website?: string;
  /** Optional free-text the user typed about the business. */
  description?: string;
}

/**
 * AI-drafted brand profile. A subset of `SeedBrandSettings` (short-key shape)
 * the model fills so the result can be merged straight into a business via
 * `updateBusiness`. `accounts` is intentionally excluded — that's connected,
 * not inferred.
 */
export interface BrandProfileDraft {
  summary: string;
  mission: string;
  style: string;
  tones: string[];
  colors: string[];
  font: string;
  aud: { n: string; d: string }[];
  kw: string[];
  avoid: string[];
  ctas: string[];
  tagGroups: { n: string; tags: string }[];
  prompts: string[];
  pillars: { n: string; pct: number }[];
  offers: { n: string; d: string; s: string }[];
}

export interface BrandAutofillResponse {
  profile: BrandProfileDraft;
  /** True when the draft was grounded in fetched website content. */
  sourced: boolean;
  /**
   * 'unavailable' — no API key or the daily/monthly budget is spent; the UI
   * keeps manual entry. 'failed' — the model call errored.
   */
  error?: 'unavailable' | 'failed';
}
