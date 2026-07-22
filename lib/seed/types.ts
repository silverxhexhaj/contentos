// Types for ContentOS demo/seed data, transcribed from the design prototype
// (ContentOS.dc.html). Prototype objects used short keys (n, d, ins, outs,
// cat, t, l, c, pl, h, f, etc.) — this file documents the mapping where a
// field was expanded to a clearer name.

/**
 * Business slug. The four literals are the seeded demo businesses; user-created
 * businesses get arbitrary slugs, so any string is valid. The literal union is
 * kept (via `string & {}`) purely for editor autocomplete on seed data.
 */
export type BizId = 'personal' | 'vento' | 'limited' | 'amvisa' | (string & {});

export type PlatformId = 'ig' | 'li' | 'x' | 'tt' | 'fb' | 'yt';

export type StatusId =
  | 'idea'
  | 'draft'
  | 'progress'
  | 'ready'
  | 'approval'
  | 'approved'
  | 'scheduled'
  | 'published'
  | 'failed';

// ---- BIZ ----
export interface SeedBusinessCore {
  id: BizId;
  name: string;
  short: string;
  color: string;
  industry: string;
  site: string;
  handle: string;
  caption: string;
  followers: string;
}

// ---- PLAT ----
export interface SeedPlatform {
  id: PlatformId;
  name: string;
  color: string;
  /** SVG path data for the platform glyph icon (viewBox ~0 0 12 12 / 16 16) */
  glyph: string;
}

// ---- THUMB ----
// Prototype: THUMB = { [bizId]: [colorA, colorB] }
export type SeedThumbs = Record<Exclude<BizId, never>, [string, string]>;

// ---- STATUS ----
// Prototype fields: l (label), bg (background color), c (text/accent color)
export interface SeedStatus {
  id: StatusId;
  label: string;
  bg: string;
  color: string;
}

// ---- Posts (buildPosts()) ----
export interface SeedPost {
  id: string;
  biz: BizId;
  pl: PlatformId;
  type: string;
  /**
   * Scheduled date as YYYYMMDD (e.g. 20260711). Legacy rows used day-of-month
   * only (1–31) and are read as July 2026 — see `lib/posts/dates.ts`.
   */
  day: number;
  time: string;
  status: StatusId;
  title: string;
  /** Campaign name, may be empty string */
  camp: string;
  /** Engagement rate, may be empty string */
  er: string;
  /** Reach, may be empty string */
  reach: string;
  /** Generated content — absent on seeded demo posts, present on studio-created posts */
  hook?: string;
  caption?: string;
  hashtags?: string[];
  cta?: string;
  /** Public URL of the post's AI-generated / selected image (studio-created posts). */
  imageUrl?: string;
  /** Client feedback left on the review page when changes were requested. */
  feedback?: string;
  /** Parent content package id when this post is a package projection. */
  packageId?: string;
  /** Content item id within the package. */
  packageItemId?: string;
}

// ---- SKILLS ----
// Prototype fields: n (name), d (description), cat (category), ins (inputs),
// outs (outputs), biz (optional business scoping)
export interface SeedSkill {
  id: string;
  name: string;
  description: string;
  category: string;
  inputs: string;
  outputs: string;
  biz?: BizId;
}

// ---- IDEAS ----
// Prototype fields: t (text), src (source), fmt (format)
export interface SeedIdea {
  id: string;
  kind: string;
  text: string;
  src: string;
  score: number;
  biz: BizId;
  fmt: string;
  angle: string;
}

// ---- MEDIA ----
// Prototype fields: t (title). Seeded demo assets have no url (render as
// gradient placeholders); user-uploaded assets carry a real url + storagePath.
export interface SeedMedia {
  id: string;
  biz: BizId;
  kind: string;
  title: string;
  tag: string;
  /** Public URL for an uploaded asset (absent on seeded placeholders). */
  url?: string;
  /** Object path within the `media` storage bucket (uploaded assets only). */
  storagePath?: string;
}

// ---- GEN (per-business generated content) ----
export interface SeedGeneration {
  hook: string;
  cap: string;
  short: string;
  bold: string;
  long: string;
  alt: string;
  v2: string;
  v3: string;
  tags: string[];
  cta: string;
}

// ---- BS (brand settings) — nested types ----
export interface Audience {
  n: string;
  d: string;
}

export interface HashtagGroup {
  n: string;
  tags: string;
}

export interface Pillar {
  n: string;
  pct: number;
}

export interface Offer {
  n: string;
  d: string;
  s: string;
}

export interface Account {
  pl: PlatformId;
  h: string;
  f: string;
}

export interface SeedBrandSettings {
  summary: string;
  mission: string;
  style: string;
  colors: string[];
  font: string;
  tones: string[];
  aud: Audience[];
  kw: string[];
  avoid: string[];
  ctas: string[];
  tagGroups: HashtagGroup[];
  prompts: string[];
  pillars: Pillar[];
  offers: Offer[];
  accounts: Account[];
  /**
   * "Best posts" bank — real posts (pasted by the user) that nailed the brand
   * voice. Injected as few-shot examples into every generation.
   */
  examples: string[];
  /**
   * Public token for the client review link (/review/<token>). Absent until
   * the user enables client approval for this business.
   */
  shareToken?: string;
  /** Standing rules applied to EVERY generation. One line each, max 15. */
  instructions?: string[];
  /** Free-text "everything the AI should know about this brand", max 50000 chars. */
  contextNotes?: string;
  /** Preferred posting times, "HH:MM" 24h, sorted. */
  postingSlots?: string[];
  /** Brand logo public URL for visual grounding. */
  logoUrl?: string;
  /** Visual production kit. */
  visualKit?: {
    photographyStyle?: string;
    artDirection?: string;
    bannedPatterns?: string[];
    referenceMediaIds?: string[];
  };
}

// Business merged with its full brand context (used by businesses.ts)
export interface SeedBusiness extends SeedBusinessCore, SeedBrandSettings {}

// ---- ANA (analytics) ----
export interface AnalyticsPlatformShare {
  pl: PlatformId;
  v: number;
}

export interface AnalyticsKpiSet {
  fol: string;
  folD: string;
  er: string;
  erD: string;
  reach: string;
  reachD: string;
  clicks: string;
  clicksD: string;
}

export interface SeedAnalytics {
  series: number[];
  plats: AnalyticsPlatformShare[];
  heat: number[][];
  // Keyed by business slug + 'all'. Partial because user-created businesses
  // have no seeded KPI set — callers must handle undefined.
  kpis: { all: AnalyticsKpiSet } & Partial<Record<BizId, AnalyticsKpiSet>>;
}
