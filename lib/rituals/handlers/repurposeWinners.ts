// Pure winner-selection logic for the "Repurpose Winners" ritual.
// Kept free of side effects so it can be unit-tested in isolation — the
// execution layer (lib/rituals/run.ts) handles AI + persistence.

import type { SeedPost, PlatformId } from '@/lib/seed/types';

export interface WinnerPlan {
  source: SeedPost;
  targetPlatform: PlatformId;
}

/** Platform preference order for the repurpose target. */
export const PLATFORM_ROTATION: PlatformId[] = ['ig', 'li', 'x', 'tt', 'fb', 'yt'];

/**
 * Pick the highest-`er` published post (for `biz`) that has a caption, and
 * choose a target platform different from its own by walking PLATFORM_ROTATION.
 * Returns null when there is no eligible winner.
 */
export function planRepurpose(posts: SeedPost[], biz: string): WinnerPlan | null {
  const eligible = posts.filter(
    (p) =>
      p.biz === biz &&
      p.status === 'published' &&
      typeof p.caption === 'string' &&
      p.caption.trim().length > 0 &&
      p.er !== '' &&
      Number.isFinite(Number(p.er))
  );

  if (eligible.length === 0) return null;

  const source = eligible.reduce((best, p) =>
    Number(p.er) > Number(best.er) ? p : best
  );

  const targetPlatform =
    PLATFORM_ROTATION.find((pl) => pl !== source.pl) ?? PLATFORM_ROTATION[0];

  return { source, targetPlatform };
}
