import type { BizId, SeedBusiness, SeedIdea, SeedMedia, SeedPost } from '@/lib/seed/types';
import { useAppStore } from '@/lib/store/appStore';
import { orderedBusinessIds, useBusinessStore } from '@/lib/store/businessStore';
import { useIdeasStore } from '@/lib/store/ideasStore';
import { useMediaStore } from '@/lib/store/mediaStore';
import { usePostsStore } from '@/lib/store/postsStore';

/** Operational pages always resolve to a single business when one exists. */
export type Tenancy =
  | { mode: 'single'; businessId: BizId; business: SeedBusiness }
  | { mode: 'empty' };

export function firstBusinessId(businesses: Record<string, SeedBusiness>): BizId | null {
  const ids = orderedBusinessIds(businesses);
  return ids[0] ?? null;
}

/**
 * Validate a preferred business id against the live catalog. Falls back to the
 * first available business, or null when the user has none yet.
 */
export function resolveBusinessId(
  preferred: string | null | undefined,
  businesses: Record<string, SeedBusiness>
): BizId | null {
  if (preferred && businesses[preferred]) return preferred;
  return firstBusinessId(businesses);
}

export function resolveTenancy(
  preferred: string | null | undefined,
  businesses: Record<string, SeedBusiness>
): Tenancy {
  const businessId = resolveBusinessId(preferred, businesses);
  if (!businessId) return { mode: 'empty' };
  return { mode: 'single', businessId, business: businesses[businessId] };
}

export function postsForBusiness(posts: SeedPost[], businessId: BizId | null): SeedPost[] {
  if (!businessId) return [];
  return posts.filter((p) => p.biz === businessId);
}

export function ideasForBusiness(ideas: SeedIdea[], businessId: BizId | null): SeedIdea[] {
  if (!businessId) return [];
  return ideas.filter((i) => i.biz === businessId);
}

export function mediaForBusiness(media: SeedMedia[], businessId: BizId | null): SeedMedia[] {
  if (!businessId) return [];
  return media.filter((m) => m.biz === businessId);
}

/** Hook: active business id after hydration validation. */
export function useActiveBusinessId(): BizId | null {
  return useAppStore((s) => s.activeBusinessId);
}

export function useActiveBusiness(): SeedBusiness | null {
  const id = useActiveBusinessId();
  return useBusinessStore((s) => (id ? s.businesses[id] ?? null : null));
}

export function useScopedPosts(): SeedPost[] {
  const id = useActiveBusinessId();
  const posts = usePostsStore((s) => s.posts);
  return postsForBusiness(posts, id);
}

export function useScopedIdeas(): SeedIdea[] {
  const id = useActiveBusinessId();
  const ideas = useIdeasStore((s) => s.ideas);
  return ideasForBusiness(ideas, id);
}

export function useScopedMedia(): SeedMedia[] {
  const id = useActiveBusinessId();
  const media = useMediaStore((s) => s.media);
  return mediaForBusiness(media, id);
}
