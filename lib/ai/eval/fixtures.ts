/**
 * Evaluation harness fixtures + rubrics for content quality.
 * Used by offline eval scripts and future LLM-as-judge runs.
 */

export interface EvalBrief {
  id: string;
  industry: string;
  language: 'SQ' | 'EN' | 'SQ + EN';
  format: string;
  platforms: string[];
  prompt: string;
  mustInclude?: string[];
  mustAvoid?: string[];
}

export interface EvalRubricScore {
  voiceMatch: number; // 0-5
  specificity: number;
  factuality: number;
  platformFit: number;
  visualRelevance: number;
  editDistanceProxy: number; // lower is better; store as 0-5 inverted quality
}

export const EVAL_BRIEFS: EvalBrief[] = [
  {
    id: 'coffee-carousel-sq',
    industry: 'Specialty coffee',
    language: 'SQ',
    format: 'Carousel',
    platforms: ['ig'],
    prompt: 'Eduko audiencën mbi 3 gabime me espresson në shtëpi. Soft ask për newsletter.',
    mustInclude: ['espresso'],
    mustAvoid: ['revolutionary', 'game-changer', 'leverage'],
  },
  {
    id: 'agency-li-en',
    industry: 'AI agency',
    language: 'EN',
    format: 'LinkedIn post',
    platforms: ['li'],
    prompt: 'Share a candid lesson from shipping an AI content ops system in 2 weeks for a DTC client.',
    mustAvoid: ['synergy', 'disrupt'],
  },
  {
    id: 'thread-x-bilingual',
    industry: 'Personal brand',
    language: 'SQ + EN',
    format: 'X thread',
    platforms: ['x'],
    prompt: 'Building 3 businesses with AI — what actually worked this quarter.',
  },
  {
    id: 'reel-script',
    industry: 'Home appliances retail',
    language: 'SQ',
    format: 'Short video',
    platforms: ['tt', 'ig'],
    prompt: '30s reel: blender showdown — 3 models, one clear winner criteria.',
  },
  {
    id: 'multi-platform',
    industry: 'Specialty coffee',
    language: 'EN',
    format: 'Social post',
    platforms: ['ig', 'li', 'x'],
    prompt: 'Announce July single-origin roast drop with distinct variants per platform.',
  },
];

export function scoreHeuristic(output: {
  hooks?: string[];
  captions?: { v1: string; v2: string; v3: string };
  variants?: Array<{ platform: string; caption: string }>;
  platforms?: string[];
  mustAvoid?: string[];
}): EvalRubricScore {
  const hooks = output.hooks ?? [];
  const caps = [output.captions?.v1, output.captions?.v2, output.captions?.v3].filter(Boolean) as string[];
  const joined = [...hooks, ...caps].join(' ').toLowerCase();

  const distinctHooks = new Set(hooks.map((h) => h.trim().toLowerCase())).size;
  const voiceMatch = Math.min(5, distinctHooks + (caps.every((c) => c.length > 40) ? 2 : 0));
  const specificity = Math.min(
    5,
    Math.floor(joined.split(/\d+/).length - 1) + (joined.includes('%') ? 1 : 0) + 2
  );
  const avoided = (output.mustAvoid ?? []).filter((w) => joined.includes(w.toLowerCase()));
  const factuality = Math.max(0, 5 - avoided.length * 2);
  const platformFit =
    (output.platforms?.length ?? 1) <= 1
      ? 4
      : Math.min(5, (output.variants?.length ?? 0) >= (output.platforms?.length ?? 0) ? 5 : 2);
  const visualRelevance = caps.some((c) => c.length > 20) ? 3 : 1;
  const editDistanceProxy = caps.some((c) => /as an ai|delve|landscape|tapestry/i.test(c)) ? 1 : 4;

  return { voiceMatch, specificity, factuality, platformFit, visualRelevance, editDistanceProxy };
}

export function rubricTotal(score: EvalRubricScore): number {
  return (
    score.voiceMatch +
    score.specificity +
    score.factuality +
    score.platformFit +
    score.visualRelevance +
    score.editDistanceProxy
  );
}
