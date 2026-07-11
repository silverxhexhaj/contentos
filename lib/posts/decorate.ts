// Pure helpers that decorate a SeedPost with display-ready fields, mirroring
// the prototype's decorate() (ContentOS.dc.html ~1433-1439).

import { SEED } from '@/lib/seed';
import { useBusinessStore } from '@/lib/store/businessStore';
import { formatDateLabel } from '@/lib/posts/dates';
import type {
  BizId,
  PlatformId,
  SeedBusiness,
  SeedPost,
  SeedPlatform,
  SeedStatus,
} from '@/lib/seed/types';

export function platformMeta(pl: PlatformId | string): SeedPlatform | undefined {
  return SEED.platforms.find((p) => p.id === pl);
}

export function statusMeta(status: string): SeedStatus | undefined {
  return SEED.statuses.find((s) => s.id === status);
}

/**
 * Resolve a business by id, preferring the live DB-backed store (which holds
 * user-created businesses too) and falling back to SEED. Without this,
 * new-business posts show their raw slug and a gray thumbnail.
 */
function resolveBusiness(biz: BizId | string): SeedBusiness | undefined {
  return useBusinessStore.getState().businesses[biz as BizId] ?? SEED.businesses[biz as BizId];
}

function thumbPair(biz: BizId | string): [string, string] {
  const pair = (SEED.thumbs as Record<string, [string, string]>)[biz];
  if (pair) return pair;
  const color = resolveBusiness(biz)?.color ?? '#e5e7eb';
  return [color, color];
}

export interface DecoratedPost extends SeedPost {
  pName: string;
  pColor: string;
  pGlyph: string;
  bizName: string;
  bizShort: string;
  bizColor: string;
  stLabel: string;
  stBg: string;
  stColor: string;
  thumb: string;
  dateLabel: string;
  meta: string;
}

export function decoratePost(post: SeedPost): DecoratedPost {
  const platform = platformMeta(post.pl);
  const business = resolveBusiness(post.biz);
  const status = statusMeta(post.status);
  const [c1, c2] = thumbPair(post.biz);

  const bizName = business?.name ?? post.biz;

  return {
    ...post,
    pName: platform?.name ?? post.pl,
    pColor: platform?.color ?? '#101013',
    pGlyph: platform?.glyph ?? '',
    bizName,
    bizShort: business?.short ?? '',
    bizColor: business?.color ?? '#101013',
    stLabel: status?.label ?? post.status,
    stBg: status?.bg ?? '#eef1f1',
    stColor: status?.color ?? '#647070',
    thumb: `repeating-linear-gradient(45deg, ${c1} 0 6px, ${c2} 6px 12px)`,
    dateLabel: formatDateLabel(post.day),
    meta: `${post.type} · ${bizName}`,
  };
}
