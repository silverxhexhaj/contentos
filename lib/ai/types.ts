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
