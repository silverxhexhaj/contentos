/**
 * ContentOS data-model types (slug-based model).
 *
 * Mirrors the tables defined in `supabase/migrations/0001_init.sql`.
 * Fields are exposed in camelCase here; the underlying Postgres columns are
 * snake_case (mapping happens in the query helpers in `queries.ts`).
 *
 * Businesses are keyed by a `slug` (the app-facing `BizId`, e.g. 'vento') —
 * NOT a uuid — so posts/ideas can reference `biz` directly without a join,
 * matching the shape of `lib/seed/*`.
 */

// ---------------------------------------------------------------------------
// Shared unions
// ---------------------------------------------------------------------------

/** Social platforms supported in V1. */
export type Platform = "ig" | "li" | "x" | "tt" | "fb" | "yt";

/** Post content type. */
export type PostType =
  | "Post"
  | "Carousel"
  | "Story"
  | "Reel"
  | "Short"
  | "Thread"
  | "LinkedIn post";

/** Post lifecycle status. */
export type PostStatus =
  | "idea"
  | "draft"
  | "progress"
  | "ready"
  | "approval"
  | "approved"
  | "scheduled"
  | "published"
  | "failed";

/** Where an idea originated from. */
export type IdeaSourceKind = "note" | "url" | "voice" | "shot" | "doc";

// ---------------------------------------------------------------------------
// Nested jsonb shapes (business)
// ---------------------------------------------------------------------------

export interface Audience {
  name: string;
  description: string;
}

export interface HashtagGroup {
  name: string;
  tags: string;
}

export interface Pillar {
  name: string;
  pct: number;
}

export interface Offer {
  name: string;
  description: string;
  status: string;
}

export interface Account {
  platform: Platform;
  handle: string;
  followers: string;
}

// ---------------------------------------------------------------------------
// business
// ---------------------------------------------------------------------------

export interface DbBusiness {
  id: string;
  userId: string;

  /** app-facing business id (e.g. 'vento'), unique per user */
  slug: string;
  name: string;
  shortCode: string | null;
  brandColor: string | null;
  industry: string | null;
  website: string | null;
  handle: string | null;
  followers: string | null;

  summary: string | null;
  mission: string | null;
  writingStyle: string | null;

  tones: string[];
  keywordsUse: string[];
  keywordsAvoid: string[];
  ctas: string[];

  colors: string[];
  font: string | null;

  audiences: Audience[];
  hashtagGroups: HashtagGroup[];
  pillars: Pillar[];
  offers: Offer[];
  defaultPrompts: string[];
  accounts: Account[];
  /** "Best posts" voice examples, injected as few-shot into generations. */
  examplePosts: string[];
  /** Public token for the client review link; null until approval is enabled. */
  shareToken: string | null;
  logoUrl: string | null;
  visualKit: Record<string, unknown>;
  /** Standing rules applied to EVERY generation. */
  instructions: string[];
  /** Free-text "everything the AI should know about this brand". */
  contextNotes: string | null;
  /** Preferred posting times, "HH:MM" 24h. */
  postingSlots: string[];

  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// post
// ---------------------------------------------------------------------------

export interface DbPost {
  id: string;
  userId: string;
  biz: string; // business slug

  pl: string | null;
  type: string | null;
  status: string | null;
  day: number | null;
  time: string | null;
  title: string | null;
  hook: string | null;
  caption: string | null;
  hashtags: string[];
  cta: string | null;
  imageUrl: string | null;
  camp: string | null;
  er: string | null;
  reach: string | null;
  /** Client feedback from the review page (set when changes are requested). */
  feedback: string | null;
  packageId: string | null;
  packageItemId: string | null;

  createdAt: string;
  updatedAt: string;
}

// ---------------------------------------------------------------------------
// idea
// ---------------------------------------------------------------------------

export interface DbIdea {
  id: string;
  userId: string;
  biz: string | null;

  kind: string | null;
  text: string | null;
  src: string | null;
  score: number | null;
  fmt: string | null;
  angle: string | null;

  createdAt: string;
}

// ---------------------------------------------------------------------------
// media
// ---------------------------------------------------------------------------

export interface DbMedia {
  id: string;
  userId: string;
  biz: string | null;

  kind: string | null;
  title: string | null;
  tag: string | null;

  storagePath: string | null;
  url: string | null;
  mime: string | null;
  sizeBytes: number | null;

  createdAt: string;
}
