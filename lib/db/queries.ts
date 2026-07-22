import type { SupabaseClient } from "@supabase/supabase-js";
import { isMissingColumnError } from "@/lib/db/errors";
import type {
  Account,
  DbBusiness,
  DbIdea,
  DbMedia,
  DbPost,
  HashtagGroup,
  Offer,
  Pillar,
} from "./types";
import type {
  Account as SeedAccount,
  Audience as SeedAudience,
  BizId,
  HashtagGroup as SeedHashtagGroup,
  Offer as SeedOffer,
  Pillar as SeedPillar,
  PlatformId,
  SeedBusiness,
  SeedIdea,
  SeedMedia,
  SeedPost,
} from "@/lib/seed/types";

/**
 * Thin, typed data-access helpers over the ContentOS Supabase schema.
 *
 * Table columns are snake_case; the shapes in `types.ts` are camelCase.
 * Each helper selects the raw row and maps it to its typed, camelCase shape.
 *
 * Business rows are keyed by `slug` (the app-facing `BizId`, e.g. 'vento'),
 * so posts/ideas reference `biz` directly without needing a join.
 */

// ---------------------------------------------------------------------------
// Row shapes (raw, snake_case — as returned by Postgres)
// ---------------------------------------------------------------------------

interface BusinessRow {
  id: string;
  user_id: string;
  slug: string;
  name: string;
  short_code: string | null;
  brand_color: string | null;
  industry: string | null;
  website: string | null;
  handle: string | null;
  followers: string | null;
  summary: string | null;
  mission: string | null;
  writing_style: string | null;
  tones: string[];
  keywords_use: string[];
  keywords_avoid: string[];
  ctas: string[];
  colors: string[];
  font: string | null;
  audiences: { name: string; description: string }[];
  hashtag_groups: HashtagGroup[];
  pillars: Pillar[];
  offers: Offer[];
  default_prompts: string[];
  accounts: Account[];
  example_posts: string[];
  share_token: string | null;
  logo_url: string | null;
  visual_kit: Record<string, unknown>;
  instructions: string[];
  context_notes: string | null;
  posting_slots: string[];
  created_at: string;
  updated_at: string;
}

interface PostRow {
  id: string;
  user_id: string;
  biz: string;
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
  image_url: string | null;
  camp: string | null;
  er: string | null;
  reach: string | null;
  feedback: string | null;
  package_id: string | null;
  package_item_id: string | null;
  created_at: string;
  updated_at: string;
}

interface IdeaRow {
  id: string;
  user_id: string;
  biz: string | null;
  kind: string | null;
  text: string | null;
  src: string | null;
  score: number | null;
  fmt: string | null;
  angle: string | null;
  created_at: string;
}

interface MediaRow {
  id: string;
  user_id: string;
  biz: string | null;
  kind: string | null;
  title: string | null;
  tag: string | null;
  storage_path: string | null;
  url: string | null;
  mime: string | null;
  size_bytes: number | null;
  created_at: string;
}

// ---------------------------------------------------------------------------
// Row -> domain-type mappers (DB row -> DbBusiness/DbPost/DbIdea)
// ---------------------------------------------------------------------------

function mapBusiness(row: BusinessRow): DbBusiness {
  return {
    id: row.id,
    userId: row.user_id,
    slug: row.slug,
    name: row.name,
    shortCode: row.short_code,
    brandColor: row.brand_color,
    industry: row.industry,
    website: row.website,
    handle: row.handle,
    followers: row.followers,
    summary: row.summary,
    mission: row.mission,
    writingStyle: row.writing_style,
    tones: row.tones ?? [],
    keywordsUse: row.keywords_use ?? [],
    keywordsAvoid: row.keywords_avoid ?? [],
    ctas: row.ctas ?? [],
    colors: row.colors ?? [],
    font: row.font,
    audiences: row.audiences ?? [],
    hashtagGroups: row.hashtag_groups ?? [],
    pillars: row.pillars ?? [],
    offers: row.offers ?? [],
    defaultPrompts: row.default_prompts ?? [],
    accounts: row.accounts ?? [],
    examplePosts: row.example_posts ?? [],
    shareToken: row.share_token,
    logoUrl: row.logo_url,
    visualKit: row.visual_kit ?? {},
    instructions: row.instructions ?? [],
    contextNotes: row.context_notes,
    postingSlots: row.posting_slots ?? [],
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapPost(row: PostRow): DbPost {
  return {
    id: row.id,
    userId: row.user_id,
    biz: row.biz,
    pl: row.pl,
    type: row.type,
    status: row.status,
    day: row.day,
    time: row.time,
    title: row.title,
    hook: row.hook,
    caption: row.caption,
    hashtags: row.hashtags ?? [],
    cta: row.cta,
    imageUrl: row.image_url,
    camp: row.camp,
    er: row.er,
    reach: row.reach,
    feedback: row.feedback,
    packageId: row.package_id ?? null,
    packageItemId: row.package_item_id ?? null,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapIdea(row: IdeaRow): DbIdea {
  return {
    id: row.id,
    userId: row.user_id,
    biz: row.biz,
    kind: row.kind,
    text: row.text,
    src: row.src,
    score: row.score,
    fmt: row.fmt,
    angle: row.angle,
    createdAt: row.created_at,
  };
}

function mapMedia(row: MediaRow): DbMedia {
  return {
    id: row.id,
    userId: row.user_id,
    biz: row.biz,
    kind: row.kind,
    title: row.title,
    tag: row.tag,
    storagePath: row.storage_path,
    url: row.url,
    mime: row.mime,
    sizeBytes: row.size_bytes,
    createdAt: row.created_at,
  };
}

// ---------------------------------------------------------------------------
// DB <-> app-facing (SeedBusiness / SeedPost / SeedIdea) mappers
//
// The app's stores/components consume the shapes in `lib/seed/types.ts`
// (short keys like `n`, `d`, `pl`, `h`, `f`, `aud`, `kw`, `avoid`, `style`,
// `tagGroups`...). These helpers convert between that shape and DB rows so
// the store layer can round-trip without re-deriving the mapping.
// ---------------------------------------------------------------------------

/** `DbBusiness` -> the app's `SeedBusiness` shape. */
export function businessRowToApp(row: DbBusiness): SeedBusiness {
  return {
    id: row.slug as BizId,
    name: row.name,
    short: row.shortCode ?? "",
    color: row.brandColor ?? "#3f4a54",
    industry: row.industry ?? "",
    site: row.website ?? "",
    handle: row.handle ?? "",
    caption: row.industry ?? "",
    followers: row.followers ?? "",

    summary: row.summary ?? "",
    mission: row.mission ?? "",
    style: row.writingStyle ?? "",
    colors: row.colors,
    font: row.font ?? "",
    tones: row.tones,
    aud: row.audiences.map((a): SeedAudience => ({ n: a.name, d: a.description })),
    kw: row.keywordsUse,
    avoid: row.keywordsAvoid,
    ctas: row.ctas,
    tagGroups: row.hashtagGroups.map((g): SeedHashtagGroup => ({ n: g.name, tags: g.tags })),
    prompts: row.defaultPrompts,
    pillars: row.pillars.map((p): SeedPillar => ({ n: p.name, pct: p.pct })),
    offers: row.offers.map((o): SeedOffer => ({ n: o.name, d: o.description, s: o.status })),
    accounts: row.accounts.map((a): SeedAccount => ({
      pl: a.platform as PlatformId,
      h: a.handle,
      f: a.followers,
    })),
    examples: row.examplePosts,
    shareToken: row.shareToken ?? undefined,
    logoUrl: row.logoUrl ?? undefined,
    visualKit: (row.visualKit as SeedBusiness['visualKit']) ?? undefined,
    instructions: row.instructions ?? [],
    contextNotes: row.contextNotes ?? undefined,
    postingSlots: row.postingSlots ?? [],
  };
}

/** The app's `SeedBusiness` shape -> a row suitable for insert/upsert into `business`. */
export function appBusinessToRow(
  biz: SeedBusiness,
  userId: string
): Omit<BusinessRow, "id" | "created_at" | "updated_at"> {
  return {
    user_id: userId,
    slug: biz.id,
    name: biz.name,
    short_code: biz.short,
    brand_color: biz.color,
    industry: biz.industry,
    website: biz.site,
    handle: biz.handle,
    followers: biz.followers,
    summary: biz.summary,
    mission: biz.mission,
    writing_style: biz.style,
    tones: biz.tones,
    keywords_use: biz.kw,
    keywords_avoid: biz.avoid,
    ctas: biz.ctas,
    colors: biz.colors,
    font: biz.font,
    audiences: biz.aud.map((a) => ({ name: a.n, description: a.d })),
    hashtag_groups: biz.tagGroups.map((g) => ({ name: g.n, tags: g.tags })),
    pillars: biz.pillars.map((p) => ({ name: p.n, pct: p.pct })),
    offers: biz.offers.map((o) => ({ name: o.n, description: o.d, status: o.s })),
    default_prompts: biz.prompts,
    accounts: biz.accounts.map((a) => ({
      platform: a.pl as Account["platform"],
      handle: a.h,
      followers: a.f,
    })),
    example_posts: biz.examples ?? [],
    share_token: biz.shareToken ?? null,
    logo_url: biz.logoUrl ?? null,
    visual_kit: biz.visualKit ?? {},
    instructions: biz.instructions ?? [],
    context_notes: biz.contextNotes ?? null,
    posting_slots: biz.postingSlots ?? [],
  };
}

/** `DbPost` -> the app's `SeedPost` shape. */
export function postRowToApp(row: DbPost): SeedPost {
  return {
    id: row.id,
    biz: row.biz as BizId,
    pl: (row.pl ?? "ig") as PlatformId,
    type: row.type ?? "Post",
    day: row.day ?? 1,
    time: row.time ?? "",
    status: (row.status ?? "idea") as SeedPost["status"],
    title: row.title ?? "",
    camp: row.camp ?? "",
    er: row.er ?? "",
    reach: row.reach ?? "",
    hook: row.hook ?? undefined,
    caption: row.caption ?? undefined,
    hashtags: row.hashtags.length ? row.hashtags : undefined,
    cta: row.cta ?? undefined,
    imageUrl: row.imageUrl ?? undefined,
    feedback: row.feedback ?? undefined,
    packageId: row.packageId ?? undefined,
    packageItemId: row.packageItemId ?? undefined,
  };
}

/** The app's `SeedPost` shape -> a row suitable for insert/upsert into `post`. */
export function appPostToRow(
  post: SeedPost,
  userId: string
): Omit<PostRow, "created_at" | "updated_at"> {
  return {
    id: post.id,
    user_id: userId,
    biz: post.biz,
    pl: post.pl,
    type: post.type,
    status: post.status,
    day: post.day,
    time: post.time,
    title: post.title,
    hook: post.hook ?? null,
    caption: post.caption ?? null,
    hashtags: post.hashtags ?? [],
    cta: post.cta ?? null,
    image_url: post.imageUrl ?? null,
    camp: post.camp,
    er: post.er,
    reach: post.reach,
    feedback: post.feedback ?? null,
    package_id: post.packageId ?? null,
    package_item_id: post.packageItemId ?? null,
  };
}

/** `DbIdea` -> the app's `SeedIdea` shape. */
export function ideaRowToApp(row: DbIdea): SeedIdea {
  return {
    id: row.id,
    kind: row.kind ?? "note",
    text: row.text ?? "",
    src: row.src ?? "",
    score: row.score ?? 0,
    biz: (row.biz ?? "personal") as BizId,
    fmt: row.fmt ?? "",
    angle: row.angle ?? "",
  };
}

/** The app's `SeedIdea` shape -> a row suitable for insert/upsert into `idea`. */
export function appIdeaToRow(
  idea: SeedIdea,
  userId: string
): Omit<IdeaRow, "created_at"> {
  return {
    id: idea.id,
    user_id: userId,
    biz: idea.biz,
    kind: idea.kind,
    text: idea.text,
    src: idea.src,
    score: idea.score,
    fmt: idea.fmt,
    angle: idea.angle,
  };
}

/** `DbMedia` -> the app's `SeedMedia` shape. */
export function mediaRowToApp(row: DbMedia): SeedMedia {
  return {
    id: row.id,
    biz: (row.biz ?? "personal") as BizId,
    kind: row.kind ?? "Image",
    title: row.title ?? "Untitled",
    tag: row.tag ?? "asset",
    url: row.url ?? undefined,
    storagePath: row.storagePath ?? undefined,
  };
}

/** The app's `SeedMedia` shape -> a row suitable for insert/upsert into `media`. */
export function appMediaToRow(
  media: SeedMedia,
  userId: string,
  extra: { mime?: string; sizeBytes?: number } = {}
): Omit<MediaRow, "created_at"> {
  return {
    id: media.id,
    user_id: userId,
    biz: media.biz,
    kind: media.kind,
    title: media.title,
    tag: media.tag,
    storage_path: media.storagePath ?? null,
    url: media.url ?? null,
    mime: extra.mime ?? null,
    size_bytes: extra.sizeBytes ?? null,
  };
}

// ---------------------------------------------------------------------------
// Query helpers
// ---------------------------------------------------------------------------

/** All businesses owned by the current session's user (RLS scopes this). */
export async function getBusinesses(client: SupabaseClient): Promise<DbBusiness[]> {
  const { data, error } = await client
    .from("business")
    .select("*")
    .order("created_at", { ascending: true });

  if (error) throw error;
  return (data as BusinessRow[]).map(mapBusiness);
}

/** Posts, optionally scoped to a single business slug. */
export async function getPosts(
  client: SupabaseClient,
  options: { biz?: string } = {}
): Promise<DbPost[]> {
  let query = client.from("post").select("*").order("created_at", { ascending: false });

  if (options.biz) {
    query = query.eq("biz", options.biz);
  }

  const { data, error } = await query;
  if (error) throw error;
  return (data as PostRow[]).map(mapPost);
}

/** Ideas for the current user, newest first. */
export async function getIdeas(client: SupabaseClient): Promise<DbIdea[]> {
  const { data, error } = await client
    .from("idea")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as IdeaRow[]).map(mapIdea);
}

// ---------------------------------------------------------------------------
// Client review (public share link) helpers — used with the service-role
// client from server code only; they filter explicitly since RLS is bypassed.
// ---------------------------------------------------------------------------

/** Look up a business by its public review share token. */
export async function getBusinessByShareToken(
  client: SupabaseClient,
  token: string
): Promise<DbBusiness | null> {
  const { data, error } = await client
    .from("business")
    .select("*")
    .eq("share_token", token)
    .maybeSingle();

  if (error) throw error;
  return data ? mapBusiness(data as BusinessRow) : null;
}

/** Posts awaiting client review for one business (owner-scoped). Approved posts are omitted. */
export async function getReviewPosts(
  client: SupabaseClient,
  userId: string,
  biz: string
): Promise<DbPost[]> {
  const { data, error } = await client
    .from("post")
    .select("*")
    .eq("user_id", userId)
    .eq("biz", biz)
    .eq("status", "approval")
    .order("day", { ascending: true })
    .order("time", { ascending: true });

  if (error) throw error;
  return (data as PostRow[]).map(mapPost);
}

/** Look up one of the current user's businesses by slug. */
export async function getBusinessBySlug(
  client: SupabaseClient,
  slug: string
): Promise<DbBusiness | null> {
  const { data, error } = await client
    .from("business")
    .select("*")
    .eq("slug", slug)
    .maybeSingle();

  if (error) throw error;
  return data ? mapBusiness(data as BusinessRow) : null;
}

// ---------------------------------------------------------------------------
// Mutation helpers
// ---------------------------------------------------------------------------

/** Insert or update a business (keyed by `user_id, slug`). */
export async function upsertBusiness(
  client: SupabaseClient,
  business: SeedBusiness,
  userId: string
): Promise<DbBusiness> {
  const row = appBusinessToRow(business, userId);
  let { data, error } = await client
    .from("business")
    .upsert(row, { onConflict: "user_id,slug" })
    .select("*")
    .single();

  // Pre-0005/0008/0009 schema: retry without the new columns so existing
  // brand-settings saves keep working (voice examples / review link /
  // standing instructions / brand context / posting slots won't persist
  // until the relevant migration is applied).
  if (isMissingColumnError(error)) {
    console.warn(
      "Supabase migration pending — saving business without newer brand columns."
    );
    const {
      example_posts: _examples,
      share_token: _token,
      logo_url: _logo,
      visual_kit: _kit,
      instructions: _instructions,
      context_notes: _contextNotes,
      posting_slots: _postingSlots,
      ...legacyRow
    } = row;
    ({ data, error } = await client
      .from("business")
      .upsert(legacyRow, { onConflict: "user_id,slug" })
      .select("*")
      .single());
  }

  if (error) throw error;
  return mapBusiness(data as BusinessRow);
}

/** Insert or update a post (keyed by `id`). */
export async function upsertPost(
  client: SupabaseClient,
  post: SeedPost,
  userId: string
): Promise<DbPost> {
  const row = appPostToRow(post, userId);
  let { data, error } = await client
    .from("post")
    .upsert(row, { onConflict: "id" })
    .select("*")
    .single();

  // Pre-0005 schema fallback (see upsertBusiness).
  if (isMissingColumnError(error)) {
    console.warn(
      "Supabase migration pending — saving post without newer package columns."
    );
    const {
      feedback: _feedback,
      package_id: _pkg,
      package_item_id: _item,
      ...legacyRow
    } = row;
    ({ data, error } = await client
      .from("post")
      .upsert(legacyRow, { onConflict: "id" })
      .select("*")
      .single());
  }

  if (error) throw error;
  return mapPost(data as PostRow);
}

/** Delete a post by id. */
export async function deletePost(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from("post").delete().eq("id", id);
  if (error) throw error;
}

/** Insert or update an idea (keyed by `id`). */
export async function upsertIdea(
  client: SupabaseClient,
  idea: SeedIdea,
  userId: string
): Promise<DbIdea> {
  const row = appIdeaToRow(idea, userId);
  const { data, error } = await client
    .from("idea")
    .upsert(row, { onConflict: "id" })
    .select("*")
    .single();

  if (error) throw error;
  return mapIdea(data as IdeaRow);
}

/** Delete an idea by id. */
export async function deleteIdea(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from("idea").delete().eq("id", id);
  if (error) throw error;
}

/** Media assets for the current user, newest first. */
export async function getMedia(client: SupabaseClient): Promise<DbMedia[]> {
  const { data, error } = await client
    .from("media")
    .select("*")
    .order("created_at", { ascending: false });

  if (error) throw error;
  return (data as MediaRow[]).map(mapMedia);
}

/** Insert or update a media asset (keyed by `id`). */
export async function upsertMedia(
  client: SupabaseClient,
  media: SeedMedia,
  userId: string,
  extra: { mime?: string; sizeBytes?: number } = {}
): Promise<DbMedia> {
  const row = appMediaToRow(media, userId, extra);
  const { data, error } = await client
    .from("media")
    .upsert(row, { onConflict: "id" })
    .select("*")
    .single();

  if (error) throw error;
  return mapMedia(data as MediaRow);
}

/** Delete a media asset by id (row only; caller removes the storage object). */
export async function deleteMedia(client: SupabaseClient, id: string): Promise<void> {
  const { error } = await client.from("media").delete().eq("id", id);
  if (error) throw error;
}

/**
 * Upload raw bytes to the `media` bucket under the user's folder and return
 * the object path + public URL. Path is `<userId>/<mediaId>.<ext>`, with the
 * extension derived from `contentType` (e.g. `image/png` -> `png`, falling
 * back to `bin`). Used by server routes that have base64/bytes rather than a
 * `File` (browser-only) — e.g. persisting AI-generated images.
 */
export async function uploadMediaBytes(
  client: SupabaseClient,
  bytes: Uint8Array,
  contentType: string,
  userId: string,
  mediaId: string
): Promise<{ storagePath: string; url: string }> {
  const extFromType = contentType.includes("/") ? contentType.split("/").pop() : undefined;
  const ext = (extFromType || "bin").toLowerCase();
  const storagePath = `${userId}/${mediaId}.${ext}`;

  const { error } = await client.storage.from("media").upload(storagePath, bytes, {
    cacheControl: "3600",
    upsert: true,
    contentType,
  });
  if (error) throw error;

  const { data } = client.storage.from("media").getPublicUrl(storagePath);
  return { storagePath, url: data.publicUrl };
}

/**
 * Upload a file to the `media` bucket under the user's folder and return the
 * object path + public URL. Path is `<userId>/<mediaId>.<ext>`.
 */
export async function uploadMediaFile(
  client: SupabaseClient,
  file: File,
  userId: string,
  mediaId: string
): Promise<{ storagePath: string; url: string }> {
  const extFromName = file.name.includes(".") ? file.name.split(".").pop() : undefined;
  const extFromType = file.type.includes("/") ? file.type.split("/").pop() : undefined;
  const ext = (extFromName || extFromType || "bin").toLowerCase();
  const storagePath = `${userId}/${mediaId}.${ext}`;

  const { error } = await client.storage.from("media").upload(storagePath, file, {
    cacheControl: "3600",
    upsert: true,
    contentType: file.type || undefined,
  });
  if (error) throw error;

  const { data } = client.storage.from("media").getPublicUrl(storagePath);
  return { storagePath, url: data.publicUrl };
}
