/**
 * Format-specific structured generation helpers and contracts.
 */

import type {
  CarouselSlide,
  ContentFormat,
  PlatformVariant,
  StoryFrame,
  ThreadPost,
  VideoScript,
  ContentPackageSnapshot,
} from '@/lib/packages/types';
import type { PlatformId } from '@/lib/seed/types';

export interface StructuredGenerateResponse {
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
  /** Per-platform adapted copy when multiple platforms were requested. */
  variants?: PlatformVariant[];
}

function asString(v: unknown): string {
  return typeof v === 'string' ? v.trim() : '';
}

function asStringArray(v: unknown): string[] {
  if (!Array.isArray(v)) return [];
  return v.map((x) => asString(x)).filter(Boolean);
}

function normalizeSlides(input: unknown): CarouselSlide[] | undefined {
  if (!Array.isArray(input) || input.length === 0) return undefined;
  const slides = input
    .map((raw, i) => {
      if (!raw || typeof raw !== 'object') return null;
      const o = raw as Record<string, unknown>;
      const headline = asString(o.headline ?? o.title);
      const body = asString(o.body ?? o.text);
      if (!headline && !body) return null;
      return {
        index: typeof o.index === 'number' ? o.index : i,
        headline: headline || `Slide ${i + 1}`,
        body,
        visualDirection: asString(o.visualDirection) || undefined,
        imageUrl: asString(o.imageUrl) || undefined,
      } satisfies CarouselSlide;
    })
    .filter(Boolean) as CarouselSlide[];
  return slides.length ? slides : undefined;
}

function normalizeFrames(input: unknown): StoryFrame[] | undefined {
  if (!Array.isArray(input) || input.length === 0) return undefined;
  const frames = input
    .map((raw, i) => {
      if (!raw || typeof raw !== 'object') return null;
      const o = raw as Record<string, unknown>;
      const text = asString(o.text);
      if (!text) return null;
      return {
        index: typeof o.index === 'number' ? o.index : i,
        text,
        stickerHint: asString(o.stickerHint) || undefined,
        visualDirection: asString(o.visualDirection) || undefined,
        imageUrl: asString(o.imageUrl) || undefined,
      } satisfies StoryFrame;
    })
    .filter(Boolean) as StoryFrame[];
  return frames.length ? frames : undefined;
}

function normalizeThread(input: unknown): ThreadPost[] | undefined {
  if (!Array.isArray(input) || input.length === 0) return undefined;
  const thread = input
    .map((raw, i) => {
      if (typeof raw === 'string' && raw.trim()) {
        return { index: i, text: raw.trim() } satisfies ThreadPost;
      }
      if (!raw || typeof raw !== 'object') return null;
      const o = raw as Record<string, unknown>;
      const text = asString(o.text);
      if (!text) return null;
      return {
        index: typeof o.index === 'number' ? o.index : i,
        text,
      } satisfies ThreadPost;
    })
    .filter(Boolean) as ThreadPost[];
  return thread.length ? thread : undefined;
}

function normalizeVideo(input: unknown): VideoScript | undefined {
  if (!input || typeof input !== 'object') return undefined;
  const o = input as Record<string, unknown>;
  const hook = asString(o.hook);
  const spokenScript = asString(o.spokenScript ?? o.script);
  const valueBeats = asStringArray(o.valueBeats);
  const cta = asString(o.cta);
  if (!hook && !spokenScript && valueBeats.length === 0) return undefined;
  return {
    hook,
    valueBeats,
    cta,
    onScreenText: asStringArray(o.onScreenText),
    shotList: asStringArray(o.shotList),
    spokenScript: spokenScript || [hook, ...valueBeats, cta].filter(Boolean).join('\n\n'),
  };
}

function normalizeVariants(input: unknown): PlatformVariant[] | undefined {
  if (!Array.isArray(input) || input.length === 0) return undefined;
  const variants = input
    .map((raw) => {
      if (!raw || typeof raw !== 'object') return null;
      const o = raw as Record<string, unknown>;
      const platform = asString(o.platform) as PlatformId;
      if (!platform) return null;
      const caption = asString(o.caption);
      const hook = asString(o.hook);
      if (!caption && !hook) return null;
      return {
        platform,
        hook,
        caption,
        hashtags: asStringArray(o.hashtags),
        cta: asString(o.cta),
        altText: asString(o.altText) || undefined,
        slides: normalizeSlides(o.slides),
        frames: normalizeFrames(o.frames),
        thread: normalizeThread(o.thread),
        video: normalizeVideo(o.video),
        imageUrl: asString(o.imageUrl) || undefined,
        imageRatio: asString(o.imageRatio) || undefined,
      } satisfies PlatformVariant;
    })
    .filter(Boolean) as PlatformVariant[];
  return variants.length ? variants : undefined;
}

/** Normalize model/tool output into a StructuredGenerateResponse or null. */
export function normalizeStructuredGenerate(input: unknown): StructuredGenerateResponse | null {
  if (!input || typeof input !== 'object') return null;
  const obj = input as Record<string, unknown>;

  const hooks = asStringArray(obj.hooks);
  if (hooks.length !== 3) return null;

  const captionsInput = (obj.captions ?? {}) as Record<string, unknown>;
  const captions = {
    v1: asString(captionsInput.v1),
    v2: asString(captionsInput.v2),
    v3: asString(captionsInput.v3),
  };
  if (!captions.v1 || !captions.v2 || !captions.v3) return null;

  const hashtags = asStringArray(obj.hashtags);
  const cta = asString(obj.cta);
  if (!cta) return null;

  return {
    hooks,
    captions,
    hashtags,
    cta,
    altText: asString(obj.altText) || undefined,
    visualDirection: asString(obj.visualDirection) || undefined,
    slides: normalizeSlides(obj.slides),
    frames: normalizeFrames(obj.frames),
    thread: normalizeThread(obj.thread),
    video: normalizeVideo(obj.video),
    variants: normalizeVariants(obj.variants),
  };
}

/** Build a package snapshot from structured generate output + studio selection. */
export function snapshotFromGenerate(
  data: StructuredGenerateResponse,
  opts: {
    platforms: PlatformId[];
    selectedVersion?: 1 | 2 | 3;
    selectedHookIdx?: number;
    imgRatio?: string;
    imgUrl?: string;
  }
): ContentPackageSnapshot {
  const variants =
    data.variants && data.variants.length
      ? data.variants
      : opts.platforms.map((platform) => ({
          platform,
          hook: data.hooks[0] ?? '',
          caption: data.captions.v1,
          hashtags: data.hashtags,
          cta: data.cta,
          altText: data.altText,
          slides: data.slides,
          frames: data.frames,
          thread: data.thread,
          video: data.video,
          imageUrl: opts.imgUrl,
          imageRatio: opts.imgRatio,
        }));

  return {
    hooks: data.hooks,
    captions: data.captions,
    hashtags: data.hashtags,
    cta: data.cta,
    variants,
    slides: data.slides,
    frames: data.frames,
    thread: data.thread,
    video: data.video,
    altText: data.altText,
    visualDirection: data.visualDirection,
    selectedVersion: opts.selectedVersion ?? 1,
    selectedHookIdx: opts.selectedHookIdx ?? 0,
    imgRatio: opts.imgRatio,
    imgUrl: opts.imgUrl,
  };
}

/** Derive slides from caption paragraphs when the model didn't emit slides. */
export function slidesFromCaption(caption: string, max = 6): CarouselSlide[] {
  const parts = caption
    .split(/\n{2,}|\n(?=\d+[\.\)])/)
    .map((p) => p.trim())
    .filter(Boolean)
    .slice(0, max);
  if (parts.length <= 1) {
    return [
      { index: 0, headline: parts[0]?.slice(0, 80) || 'Cover', body: parts[0] || '' },
      { index: 1, headline: 'Point', body: caption },
      { index: 2, headline: 'CTA', body: 'Save this for later.' },
    ];
  }
  return parts.map((text, i) => {
    const lines = text.split('\n').map((l) => l.trim()).filter(Boolean);
    return {
      index: i,
      headline: (lines[0] || `Slide ${i + 1}`).slice(0, 80),
      body: lines.slice(1).join('\n') || lines[0] || '',
    };
  });
}

export function formatNeedsSlides(format: string): boolean {
  return format === 'Carousel';
}

export function formatNeedsFrames(format: string): boolean {
  return format === 'Story';
}

export function formatNeedsThread(format: string): boolean {
  return format === 'X thread';
}

export function formatNeedsVideo(format: string): boolean {
  return format === 'Short video';
}

export function platformCharLimit(platform: PlatformId | string): number | null {
  switch (platform) {
    case 'x':
      return 280;
    case 'li':
      return 3000;
    case 'ig':
      return 2200;
    case 'tt':
      return 2200;
    case 'fb':
      return 63206;
    case 'yt':
      return 100;
    default:
      return null;
  }
}

export type { ContentFormat };
