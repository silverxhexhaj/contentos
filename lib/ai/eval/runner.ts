/**
 * Offline evaluation runner — scores fixture briefs with the heuristic rubric.
 * Run via: npx vitest run lib/ai/eval/runner.test.ts
 */

import { EVAL_BRIEFS, scoreHeuristic, type EvalRubricScore } from './fixtures';

export interface EvalRunResult {
  briefId: string;
  score: EvalRubricScore;
  average: number;
}

/** Deterministic sample outputs for offline scoring (no live API calls). */
const SAMPLE_OUTPUTS: Record<
  string,
  {
    hooks: string[];
    captions: { v1: string; v2: string; v3: string };
    variants: Array<{ platform: string; caption: string }>;
  }
> = {
  'coffee-carousel-sq': {
    hooks: ['3 gabime me espresson', 'Mos e digj kafejne'],
    captions: {
      v1: 'Espresso në shtëpi: tre gabime që shkatërrojnë shijen. Soft ask për newsletter.',
      v2: 'Gabimi #1 me espresson…',
      v3: 'Ruaje këtë checklist.',
    },
    variants: [{ platform: 'ig', caption: 'Espresso tip carousel' }],
  },
  'agency-li-en': {
    hooks: ['We shipped AI content ops in 2 weeks'],
    captions: {
      v1: 'A candid lesson from shipping an AI content ops system for a DTC client in two weeks.',
      v2: 'What broke first: brand voice consistency.',
      v3: 'What worked: versioned packages + client review locks.',
    },
    variants: [{ platform: 'li', caption: 'LinkedIn lesson' }],
  },
  'thread-x-bilingual': {
    hooks: ['3 businesses + AI'],
    captions: {
      v1: '1/ Building with AI this quarter',
      v2: '2/ What worked',
      v3: '3/ What did not',
    },
    variants: [{ platform: 'x', caption: 'Thread' }],
  },
  'reel-script': {
    hooks: ['Blender showdown'],
    captions: {
      v1: '30s: 3 models, one winner criteria.',
      v2: 'Watch the freeze frame.',
      v3: 'CTA: visit store.',
    },
    variants: [
      { platform: 'tt', caption: 'Reel' },
      { platform: 'ig', caption: 'Reel' },
    ],
  },
  'multi-platform': {
    hooks: ['July roast drop'],
    captions: {
      v1: 'IG: sensory, visual.',
      v2: 'LI: sourcing story.',
      v3: 'X: punchy drop alert.',
    },
    variants: [
      { platform: 'ig', caption: 'Instagram roast drop' },
      { platform: 'li', caption: 'LinkedIn sourcing' },
      { platform: 'x', caption: 'X punchy' },
    ],
  },
};

export function runEvalFixtures(): EvalRunResult[] {
  return EVAL_BRIEFS.map((brief) => {
    const sample = SAMPLE_OUTPUTS[brief.id] ?? {
      hooks: [brief.prompt.slice(0, 40)],
      captions: { v1: brief.prompt, v2: brief.prompt, v3: brief.prompt },
      variants: brief.platforms.map((platform) => ({ platform, caption: brief.prompt })),
    };
    const score = scoreHeuristic({
      ...sample,
      platforms: brief.platforms,
      mustAvoid: brief.mustAvoid,
    });
    const average =
      (score.voiceMatch +
        score.specificity +
        score.factuality +
        score.platformFit +
        score.visualRelevance +
        score.editDistanceProxy) /
      6;
    return { briefId: brief.id, score, average };
  });
}
