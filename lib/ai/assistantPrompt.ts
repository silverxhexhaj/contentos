// Pure prompt builder for the Create Studio "Review with AI" chat rail
// (StudioChat / app/api/ai/assistant). Kept dependency-free (no fetch, no
// Supabase) so it's trivially unit-testable — see assistantPrompt.test.ts.

import type { SeedBusiness } from '@/lib/seed/types';

export interface AssistantContext {
  instruction: string;
  caption: string;
  hook?: string;
  platform?: string;
  language?: string;
}

/**
 * Renders the brand-voice block shared by every AI route that needs to stay
 * on-brand (transform, assistant, …): name, style, tones, keywords to favor
 * or avoid, and up to two "match the rhythm, never copy" voice examples.
 */
export function brandVoiceBlock(brand: SeedBusiness): string {
  const lines = [`Brand: ${brand.name}.`];
  if (brand.style) lines.push(`Voice: ${brand.style}`);
  if (brand.tones?.length) lines.push(`Tones: ${brand.tones.join(', ')}`);
  if (brand.kw?.length) lines.push(`Favor: ${brand.kw.join(', ')}`);
  if (brand.avoid?.length) lines.push(`Never use: ${brand.avoid.join(', ')}`);
  const examples = (brand.examples ?? []).filter((e) => e.trim()).slice(0, 2);
  if (examples.length) {
    lines.push('Voice examples (match rhythm, never copy):');
    examples.forEach((ex, i) => lines.push(`--- ${i + 1} ---\n${ex.trim()}`));
  }
  return lines.join('\n');
}

/**
 * System prompt for the studio chat assistant: an on-brand editor persona
 * grounded in the brand-voice block, the current draft (caption/hook/
 * platform/language), and the user's freeform instruction — with a strict
 * instruction to reply conversationally AND, only when the user asked for an
 * edit, return the revised caption. The model must return ONLY JSON:
 * {"reply": string, "caption"?: string} — no markdown fences, no commentary.
 */
export function buildAssistantSystemPrompt(brand: SeedBusiness, ctx: AssistantContext): string {
  const parts = [
    'You are an on-brand content editor and creative partner chatting with the ' +
      'user inside the ContentOS Create Studio about their current draft. Be ' +
      'concise, specific, and helpful — like a sharp collaborator, not a form.',
    brandVoiceBlock(brand),
    'Current draft:',
    `Caption:\n${ctx.caption || '(empty)'}`,
  ];
  if (ctx.hook) parts.push(`Hook: ${ctx.hook}`);
  if (ctx.platform) parts.push(`Platform: ${ctx.platform}`);
  if (ctx.language) parts.push(`Language: ${ctx.language}`);
  parts.push(`User: ${ctx.instruction}`);
  parts.push(
    'Reply conversationally to the user. If — and only if — the user asked for ' +
      'an edit to the caption, also produce the FULL revised caption text (not a ' +
      'diff, not just the changed part). Stay in the brand voice above; never ' +
      'invent facts, offers, or claims not implied by the draft. ' +
      'Return ONLY JSON — no markdown fences, no commentary — matching exactly ' +
      'this shape: {"reply": string, "caption"?: string}. Omit "caption" ' +
      'entirely when no caption edit was requested.'
  );
  return parts.join('\n\n');
}
