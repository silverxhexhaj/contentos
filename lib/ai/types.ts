// Shared AI request/response contract for the Create Studio + content packages.

import type { SeedBusiness } from '@/lib/seed/types';
import type {
  CarouselSlide,
  PlatformVariant,
  StoryFrame,
  ThreadPost,
  VideoScript,
} from '@/lib/packages/types';

export interface GenerateRequest {
  prompt: string;
  businessId: string;
  /** Optional edited brand context; server prefers DB brand when available. */
  brand?: SeedBusiness;
  format: string;
  platforms: string[];
  tone: string;
  language: string;
  ctaStyle: string;
  length: string;
  objective: string;
  audience: string;
  creativity: number;
  model: string;
  useProducts: boolean;
  usePillars: boolean;
  useOffers: boolean;
  /** Optional skill name that shapes the generation instructions. */
  skill?: string | null;
  /** Prior client feedback to address in this revision. */
  clientFeedback?: string | null;
  /** Attached media URLs / reference notes for grounding. */
  attachments?: Array<{ kind: string; url?: string; note?: string }>;
  /** Existing package id when regenerating. */
  packageId?: string | null;
}

/** Legacy flat shape — still returned for backwards-compatible clients. */
export interface GenerateResponse {
  hooks: string[];
  captions: { v1: string; v2: string; v3: string };
  hashtags: string[];
  cta: string;
  altText?: string;
  visualDirection?: string;
  slides?: CarouselSlide[];
  frames?: StoryFrame[];
  thread?: ThreadPost[];
  video?: VideoScript;
  variants?: PlatformVariant[];
  /** Persisted package id when the server saved a package. */
  packageId?: string;
  generationRunId?: string;
}

export interface AiErrorResponse {
  error: 'unavailable' | 'failed';
  message?: string;
}

export type TransformKind =
  | 'rewrite'
  | 'shorten'
  | 'expand'
  | 'bold'
  | 'translate'
  | 'improveCta'
  | 'hashtags'
  | 'adaptPlatform'
  | 'regenHook';

export interface TransformRequest {
  caption: string;
  kind: TransformKind;
  businessId: string;
  language: string;
  /** Target platform when kind is adaptPlatform. */
  platform?: string;
  hook?: string;
  format?: string;
  brand?: SeedBusiness;
}

export interface TransformResponse {
  caption: string;
  hook?: string;
  hashtags?: string[];
}

/** Body for the Studio chat's freeform "Review with AI" endpoint. Isolated
 *  from TransformRequest — this is conversational, not a fixed-kind edit. */
export interface AssistantRequest {
  businessId: string;
  instruction: string;
  caption: string;
  hook?: string;
  platform?: string;
  language?: string;
}

export interface AssistantResponse {
  reply: string;
  /** Present only when the user's instruction implied a caption edit. */
  caption?: string;
}

export interface GenerateImageRequest {
  businessId: string;
  brand?: SeedBusiness;
  ratio: string;
  hook?: string;
  caption?: string;
  prompt?: string;
  format?: string;
  /** Optional user art-direction override. */
  imageBrief?: string;
  /** Reference image URLs (product, logo, mood). */
  referenceUrls?: string[];
  /** How many variants to return (1–4). */
  variantCount?: number;
  packageId?: string | null;
  /** Image provider: `gemini` or `openai` (gpt-image-1). */
  provider?: 'gemini' | 'openai' | null;
}

export interface ImageVariant {
  imageBase64: string;
  mimeType: string;
  concept?: string;
}

export interface GenerateImageResponse {
  imageBase64: string;
  mimeType: string;
  /** Additional variants when requested. */
  variants?: ImageVariant[];
  concept?: string;
  promptUsed?: string;
  provider?: 'gemini' | 'openai';
  /** Present when the server persisted the primary image to the media store. */
  mediaId?: string;
  url?: string;
  storagePath?: string;
}

export interface GenerateImageErrorResponse {
  error: 'unavailable' | 'quota' | 'failed';
  message?: string;
}

export interface BrandAutofillRequest {
  name: string;
  industry: string;
  website?: string;
  description?: string;
}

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
  photographyStyle?: string;
  artDirection?: string;
}

export interface BrandAutofillResponse {
  profile: BrandProfileDraft;
  sourced: boolean;
  error?: 'unavailable' | 'failed';
}
