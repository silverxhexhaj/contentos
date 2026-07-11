// Image generation provider — Google Gemini "Nano Banana"
// (gemini-2.5-flash-image). Kept as its own module behind a small interface so
// a second provider (e.g. OpenAI gpt-image-1) can be added post-launch without
// touching the route or the studio store.

import { GoogleGenAI } from '@google/genai';
import type { GenerateRequest } from '@/lib/ai/types';
import type { SeedBusiness } from '@/lib/seed/types';

const IMAGE_MODEL = 'gemini-2.5-flash-image';

// Flat per-image cost estimate (USD) for the daily budget ledger. Nano Banana
// bills per generated image; keep in sync with pricing.
export const IMAGE_COST_USD = 0.04;

/** Studio ratio chips → Gemini aspect-ratio strings (all natively supported). */
const RATIO_MAP: Record<string, string> = {
  '1:1': '1:1',
  '4:5': '4:5',
  '9:16': '9:16',
};

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export interface GenerateImageParams {
  brand?: SeedBusiness;
  businessId: string;
  ratio: string;
  /** The generated hook, used as the visual subject when present. */
  hook?: string;
  /** The current caption, for additional visual context. */
  caption?: string;
  /** The studio idea prompt. */
  prompt?: string;
  format?: string;
}

export interface GeneratedImage {
  base64: string;
  mimeType: string;
}

/**
 * Composes an on-brand image prompt from the business's visual identity plus
 * the current hook/caption, so the user gets a relevant image without writing
 * a separate image prompt.
 */
function composeImagePrompt(params: GenerateImageParams): string {
  const { brand, hook, caption, prompt, format } = params;
  const lines: string[] = [];

  lines.push(
    'Generate a high-quality, professional social media image for a brand post. ' +
      'No text, letters, watermarks, or logos in the image — clean visual only.'
  );

  if (brand) {
    lines.push('');
    lines.push(`Brand: ${brand.name}${brand.industry ? ` (${brand.industry})` : ''}.`);
    if (brand.summary) lines.push(`About: ${brand.summary}`);
    if (brand.style) lines.push(`Visual style should feel: ${brand.style}`);
    if (brand.colors?.length) {
      lines.push(`Use a color palette drawn from: ${brand.colors.join(', ')}.`);
    } else if (brand.color) {
      lines.push(`Accent color: ${brand.color}.`);
    }
  }

  const subject = (hook || prompt || caption || '').trim();
  if (subject) {
    lines.push('');
    lines.push(`The image should visually express this idea: "${subject.slice(0, 300)}".`);
  }

  if (format) {
    lines.push('');
    lines.push(`Intended for a ${format}. Compose it to work well cropped for social feeds.`);
  }

  lines.push('');
  lines.push(
    'Photorealistic or tasteful editorial style, strong composition, natural lighting, ' +
      'social-media ready. Avoid stocky/generic AI aesthetics.'
  );

  return lines.join('\n');
}

/** Builds the image prompt from a full GenerateRequest-style payload. */
export function imagePromptFromRequest(req: GenerateRequest, hook?: string, caption?: string): string {
  return composeImagePrompt({
    brand: req.brand,
    businessId: req.businessId,
    ratio: '4:5',
    hook,
    caption,
    prompt: req.prompt,
    format: req.format,
  });
}

/**
 * Generates one on-brand image via Nano Banana. Returns the raw base64 + mime.
 * Throws on API/config errors — callers decide how to surface them.
 */
export async function generateBrandImage(params: GenerateImageParams): Promise<GeneratedImage> {
  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const ai = new GoogleGenAI({ apiKey });
  const aspectRatio = RATIO_MAP[params.ratio] ?? '1:1';

  const response = await ai.models.generateContent({
    model: IMAGE_MODEL,
    contents: composeImagePrompt(params),
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio },
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    const inline = part.inlineData;
    if (inline?.data) {
      return { base64: inline.data, mimeType: inline.mimeType ?? 'image/png' };
    }
  }

  throw new Error('No image returned from the model');
}
