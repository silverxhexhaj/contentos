// Gated caption adaptation for the Repurpose Winners ritual.
//
// Adapts a caption to a target platform in the brand voice. Degrades
// gracefully: when no text-provider key is configured (or any call fails),
// it returns the original caption unchanged and never throws.
//
// NOTE: this overlaps the `adaptPlatform` branch in
// `app/api/ai/transform/route.ts`. Per the task brief we deliberately keep a
// small dedicated helper here instead of refactoring that route — the route is
// request/response + generation-run bookkeeping, while this runs headless
// inside a cron-callable ritual with different failure semantics (soft-fail,
// never throw). Refactoring the route to share code would be higher risk.

import Anthropic from '@anthropic-ai/sdk';
import { resolveModel, hasAnthropicKey, hasTextProvider } from '@/lib/ai/models';
import { createClient, recordUsage } from '@/lib/ai/client';
import { openAIText } from '@/lib/ai/openai';
import { formatGuidance } from '@/lib/ai/formatRules';

export interface AdaptCaptionBrand {
  name?: string;
  style?: string;
  tones?: string[];
  kw?: string[];
  avoid?: string[];
}

export interface AdaptCaptionArgs {
  caption: string;
  targetPlatform: string;
  brand?: AdaptCaptionBrand;
  language?: string;
}

export interface AdaptCaptionResult {
  caption: string;
  adapted: boolean;
}

function brandBlock(brand?: AdaptCaptionBrand): string {
  if (!brand) return '';
  const lines: string[] = [];
  if (brand.name) lines.push(`Brand: ${brand.name}.`);
  if (brand.style) lines.push(`Voice: ${brand.style}`);
  if (brand.tones?.length) lines.push(`Tones: ${brand.tones.join(', ')}`);
  if (brand.kw?.length) lines.push(`Favor: ${brand.kw.join(', ')}`);
  if (brand.avoid?.length) lines.push(`Never use: ${brand.avoid.join(', ')}`);
  return lines.length ? `\n\n${lines.join('\n')}` : '';
}

function parseCaption(raw: string, fallback: string): string {
  const cleaned = raw.replace(/^```(?:json)?\s*/i, '').replace(/\s*```$/i, '').trim();
  try {
    const parsed = JSON.parse(cleaned) as { caption?: string };
    if (parsed && typeof parsed.caption === 'string' && parsed.caption.trim()) {
      return parsed.caption.trim();
    }
  } catch {
    /* not JSON — fall through */
  }
  return cleaned || fallback;
}

/**
 * Adapt `caption` for `targetPlatform` in the brand voice. Returns the original
 * caption with `adapted: false` when no key is configured or the call fails.
 */
export async function adaptCaption(args: AdaptCaptionArgs): Promise<AdaptCaptionResult> {
  const original = args.caption;
  if (!original.trim() || !hasTextProvider()) {
    return { caption: original, adapted: false };
  }

  const system =
    'You are an on-brand caption editor for ContentOS. Stay in the brand voice. ' +
    'Return ONLY the requested field as JSON — no markdown fences, no commentary.' +
    brandBlock(args.brand) +
    '\n' +
    formatGuidance('Social post', [args.targetPlatform]) +
    `\nAdapt this caption for platform "${args.targetPlatform}"` +
    (args.language ? ` (language: ${args.language})` : '') +
    '. Keep the core message and CTA but fit the platform. Return {"caption":"..."}';

  try {
    const resolved = resolveModel(hasAnthropicKey() ? 'Claude Sonnet 4.5' : 'GPT-5.4');

    if (resolved.provider === 'openai') {
      const result = await openAIText({
        route: 'ritual:adaptCaption',
        model: resolved.modelId,
        system,
        user: original,
        maxTokens: 1024,
      });
      const caption = parseCaption(result.text, original);
      return caption === original
        ? { caption: original, adapted: false }
        : { caption, adapted: true };
    }

    const client = createClient();
    const response = await client.messages.create({
      model: resolved.modelId,
      max_tokens: 1024,
      system,
      messages: [{ role: 'user', content: original }],
    });
    recordUsage('ritual:adaptCaption', resolved.modelId, response.usage);
    const textBlock = response.content.find(
      (block): block is Anthropic.TextBlock => block.type === 'text'
    );
    const raw = textBlock?.text?.trim() ?? '';
    if (!raw) return { caption: original, adapted: false };
    const caption = parseCaption(raw, original);
    return caption === original
      ? { caption: original, adapted: false }
      : { caption, adapted: true };
  } catch {
    return { caption: original, adapted: false };
  }
}
