// Browser-side helpers for the smart brand-autofill flow: call the endpoint,
// and merge an AI-drafted profile into a business (either filling only the
// blanks, or replacing wholesale for a brand-new business).

import type {
  BrandAutofillRequest,
  BrandAutofillResponse,
  BrandProfileDraft,
} from './types';
import type { SeedBusiness } from '@/lib/seed/types';

const EMPTY_PROFILE: BrandProfileDraft = {
  summary: '',
  mission: '',
  style: '',
  tones: [],
  colors: [],
  font: '',
  aud: [],
  kw: [],
  avoid: [],
  ctas: [],
  tagGroups: [],
  prompts: [],
  pillars: [],
  offers: [],
};

/** POST to the brand-autofill route; never throws (returns an error shape). */
export async function requestBrandAutofill(
  input: BrandAutofillRequest
): Promise<BrandAutofillResponse> {
  try {
    const res = await fetch('/api/ai/brand-autofill', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify(input),
    });
    if (!res.ok) return { profile: EMPTY_PROFILE, sourced: false, error: 'failed' };
    return (await res.json()) as BrandAutofillResponse;
  } catch {
    return { profile: EMPTY_PROFILE, sourced: false, error: 'failed' };
  }
}

/** True when a brand field on the business is effectively unset. */
function isEmpty(value: unknown): boolean {
  if (Array.isArray(value)) return value.length === 0;
  if (typeof value === 'string') return value.trim().length === 0;
  return value == null;
}

/**
 * Turn an AI draft into a patch for `updateBusiness`.
 *
 * - `mode: 'replace'` — take every non-empty drafted field (new business setup).
 * - `mode: 'fill'` — only set fields the business hasn't defined yet, so a
 *   user's existing brand work is never overwritten by a suggestion.
 */
export function draftToPatch(
  draft: BrandProfileDraft,
  current: SeedBusiness,
  mode: 'replace' | 'fill'
): Partial<SeedBusiness> {
  const patch: Partial<SeedBusiness> = {};

  const consider = <K extends keyof SeedBusiness>(key: K, value: SeedBusiness[K]) => {
    if (isEmpty(value)) return; // never write an empty draft field over anything
    if (mode === 'fill' && !isEmpty(current[key])) return; // keep the user's value
    patch[key] = value;
  };

  consider('summary', draft.summary);
  consider('mission', draft.mission);
  consider('style', draft.style);
  consider('tones', draft.tones);
  consider('colors', draft.colors);
  consider('font', draft.font);
  consider('aud', draft.aud);
  consider('kw', draft.kw);
  consider('avoid', draft.avoid);
  consider('ctas', draft.ctas);
  consider('tagGroups', draft.tagGroups);
  consider('prompts', draft.prompts);
  consider('pillars', draft.pillars);
  consider('offers', draft.offers);

  return patch;
}

/** Count how many brand fields a draft would actually change. */
export function countPatchedFields(patch: Partial<SeedBusiness>): number {
  return Object.keys(patch).length;
}
