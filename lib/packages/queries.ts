/**
 * Content package persistence helpers (Supabase).
 */

import type { SupabaseClient } from '@supabase/supabase-js';
import type {
  ContentPackage,
  ContentPackageSnapshot,
  PackageStatus,
  GenerationRunRecord,
  ReviewEventRecord,
} from '@/lib/packages/types';
import type { PlatformId, BizId, SeedPost } from '@/lib/seed/types';
import { packageStatusToPostStatus } from '@/lib/packages/types';
import { dateKeyFromDate } from '@/lib/posts/dates';

interface PackageRow {
  id: string;
  user_id: string;
  biz: string;
  title: string | null;
  brief: string | null;
  format: string | null;
  objective: string | null;
  audience: string | null;
  language: string | null;
  tone: string | null;
  campaign: string | null;
  status: string;
  skill: string | null;
  package_json: ContentPackageSnapshot & { platforms?: PlatformId[] };
  created_at: string;
  updated_at: string;
}

function mapPackage(row: PackageRow, versionNum = 1): ContentPackage {
  const snap = row.package_json ?? ({} as ContentPackageSnapshot);
  return {
    id: row.id,
    biz: row.biz as BizId,
    title: row.title ?? '',
    brief: row.brief ?? '',
    format: row.format ?? 'Social post',
    objective: row.objective ?? '',
    audience: row.audience ?? '',
    language: row.language ?? '',
    tone: row.tone ?? '',
    campaign: row.campaign ?? '',
    status: (row.status as PackageStatus) ?? 'draft',
    skill: row.skill,
    platforms: (snap.platforms as PlatformId[]) ??
      snap.variants?.map((v) => v.platform) ??
      ['ig'],
    snapshot: {
      hooks: snap.hooks ?? [],
      captions: snap.captions ?? { v1: '', v2: '', v3: '' },
      hashtags: snap.hashtags ?? [],
      cta: snap.cta ?? '',
      variants: snap.variants ?? [],
      slides: snap.slides,
      frames: snap.frames,
      thread: snap.thread,
      video: snap.video,
      altText: snap.altText,
      visualDirection: snap.visualDirection,
      selectedVersion: snap.selectedVersion ?? 1,
      selectedHookIdx: snap.selectedHookIdx ?? 0,
      imgRatio: snap.imgRatio,
      imgUrl: snap.imgUrl,
    },
    versionNum,
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

export async function upsertContentPackage(
  client: SupabaseClient,
  pkg: {
    id?: string;
    biz: string;
    title?: string;
    brief?: string;
    format?: string;
    objective?: string;
    audience?: string;
    language?: string;
    tone?: string;
    campaign?: string;
    status?: PackageStatus;
    skill?: string | null;
    platforms: PlatformId[];
    snapshot: ContentPackageSnapshot;
  },
  userId: string
): Promise<ContentPackage> {
  const package_json = { ...pkg.snapshot, platforms: pkg.platforms };
  const row = {
    ...(pkg.id ? { id: pkg.id } : {}),
    user_id: userId,
    biz: pkg.biz,
    title: pkg.title ?? pkg.snapshot.hooks[0]?.slice(0, 64) ?? 'Untitled package',
    brief: pkg.brief ?? '',
    format: pkg.format ?? 'Social post',
    objective: pkg.objective ?? '',
    audience: pkg.audience ?? '',
    language: pkg.language ?? '',
    tone: pkg.tone ?? '',
    campaign: pkg.campaign ?? '',
    status: pkg.status ?? 'draft',
    skill: pkg.skill ?? null,
    package_json,
  };

  const { data, error } = await client
    .from('content_package')
    .upsert(row, { onConflict: 'id' })
    .select('*')
    .single();

  if (error) throw error;
  return mapPackage(data as PackageRow);
}

export async function saveContentVersion(
  client: SupabaseClient,
  packageId: string,
  userId: string,
  snapshot: ContentPackageSnapshot,
  source = 'generate'
): Promise<number> {
  const { data: existing } = await client
    .from('content_version')
    .select('version_num')
    .eq('package_id', packageId)
    .order('version_num', { ascending: false })
    .limit(1)
    .maybeSingle();

  const versionNum = (existing?.version_num ?? 0) + 1;
  const { error } = await client.from('content_version').insert({
    package_id: packageId,
    user_id: userId,
    version_num: versionNum,
    snapshot,
    source,
  });
  if (error) throw error;
  return versionNum;
}

export async function getContentPackage(
  client: SupabaseClient,
  id: string
): Promise<ContentPackage | null> {
  const { data, error } = await client
    .from('content_package')
    .select('*')
    .eq('id', id)
    .maybeSingle();
  if (error) throw error;
  if (!data) return null;
  return mapPackage(data as PackageRow);
}

export async function listContentPackages(
  client: SupabaseClient,
  biz?: string
): Promise<ContentPackage[]> {
  let query = client
    .from('content_package')
    .select('*')
    .order('updated_at', { ascending: false });
  if (biz) query = query.eq('biz', biz);
  const { data, error } = await query;
  if (error) throw error;
  return ((data ?? []) as PackageRow[]).map((r) => mapPackage(r));
}

export async function upsertContentItems(
  client: SupabaseClient,
  packageId: string,
  userId: string,
  variants: ContentPackageSnapshot['variants'],
  postIds: Record<string, string>
): Promise<void> {
  // Replace items for this package
  await client.from('content_item').delete().eq('package_id', packageId);

  if (!variants.length) return;

  const rows = variants.map((v, i) => ({
    package_id: packageId,
    user_id: userId,
    platform: v.platform,
    item_type: 'post',
    post_id: postIds[v.platform] ?? null,
    payload: v,
    image_url: v.imageUrl ?? null,
    sort_order: i,
  }));

  const { error } = await client.from('content_item').insert(rows);
  if (error) throw error;
}

export async function startGenerationRun(
  client: SupabaseClient,
  userId: string,
  input: {
    packageId?: string | null;
    biz?: string | null;
    route: string;
    model?: string;
    input: Record<string, unknown>;
  }
): Promise<string> {
  const { data, error } = await client
    .from('generation_run')
    .insert({
      user_id: userId,
      package_id: input.packageId ?? null,
      biz: input.biz ?? null,
      route: input.route,
      model: input.model ?? null,
      status: 'running',
      input: input.input,
    })
    .select('id')
    .single();
  if (error) throw error;
  return data.id as string;
}

export async function completeGenerationRun(
  client: SupabaseClient,
  runId: string,
  result: {
    status: 'completed' | 'failed' | 'cancelled';
    output?: Record<string, unknown>;
    error?: string;
    costUsd?: number;
    latencyMs?: number;
  }
): Promise<void> {
  const { error } = await client
    .from('generation_run')
    .update({
      status: result.status,
      output: result.output ?? null,
      error: result.error ?? null,
      cost_usd: result.costUsd ?? 0,
      latency_ms: result.latencyMs ?? null,
      completed_at: new Date().toISOString(),
    })
    .eq('id', runId);
  if (error) throw error;
}

export async function insertReviewEvent(
  client: SupabaseClient,
  event: Omit<ReviewEventRecord, 'id' | 'createdAt'> & { userId: string }
): Promise<void> {
  const { error } = await client.from('review_event').insert({
    package_id: event.packageId ?? null,
    post_id: event.postId ?? null,
    user_id: event.userId,
    biz: event.biz,
    target_kind: event.targetKind,
    target_id: event.targetId ?? null,
    action: event.action,
    comment: event.comment ?? null,
  });
  if (error) throw error;
}

/** Project package variants into one SeedPost per platform. */
export function postsFromPackage(
  pkg: ContentPackage,
  overrides: Partial<Pick<SeedPost, 'status' | 'day' | 'time' | 'feedback'>> = {}
): SeedPost[] {
  const day = overrides.day ?? dateKeyFromDate(new Date());
  const time = overrides.time ?? '10:00';
  const status = overrides.status ?? packageStatusToPostStatus(pkg.status);
  const variants =
    pkg.snapshot.variants.length > 0
      ? pkg.snapshot.variants
      : pkg.platforms.map((platform) => ({
          platform,
          hook: pkg.snapshot.hooks[pkg.snapshot.selectedHookIdx] ?? '',
          caption: pkg.snapshot.captions[`v${pkg.snapshot.selectedVersion}` as 'v1' | 'v2' | 'v3'],
          hashtags: pkg.snapshot.hashtags,
          cta: pkg.snapshot.cta,
          imageUrl: pkg.snapshot.imgUrl,
        }));

  return variants.map((v) => {
    const caption = v.caption || pkg.snapshot.captions.v1;
    return {
      id: crypto.randomUUID(),
      biz: pkg.biz,
      pl: v.platform,
      type: formatToType(pkg.format),
      day,
      time,
      status,
      title: (caption.split('\n')[0] || v.hook || 'Untitled').slice(0, 64),
      camp: pkg.campaign === 'None' ? '' : pkg.campaign,
      er: '',
      reach: '',
      hook: v.hook || undefined,
      caption: caption || undefined,
      hashtags: v.hashtags?.length ? v.hashtags : undefined,
      cta: v.cta || undefined,
      imageUrl: (v.imageUrl || pkg.snapshot.imgUrl)?.startsWith('http')
        ? v.imageUrl || pkg.snapshot.imgUrl
        : undefined,
      feedback: overrides.feedback,
      packageId: pkg.id,
    } satisfies SeedPost;
  });
}

function formatToType(format: string): string {
  switch (format) {
    case 'Short video':
      return 'Reel';
    case 'LinkedIn post':
      return 'Post';
    case 'X thread':
      return 'Thread';
    default:
      return format.replace(/ post$/, '');
  }
}

export type { GenerationRunRecord };
