// Image generation — Gemini and/or OpenAI gpt-image-1.

import { GoogleGenAI } from '@google/genai';
import type { SeedBusiness } from '@/lib/seed/types';
import {
  GEMINI_IMAGE_MODEL,
  OPENAI_IMAGE_MODEL,
  resolveImageProvider,
  type ImageProvider,
} from '@/lib/ai/models';
import { openAIGenerateImage, OPENAI_IMAGE_COST_USD } from '@/lib/ai/openai';

export const IMAGE_COST_USD = 0.04;

const RATIO_MAP: Record<string, string> = {
  '1:1': '1:1',
  '4:5': '4:5',
  '9:16': '9:16',
};

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export interface GenerateImageParams {
  brand?: SeedBusiness & {
    logoUrl?: string;
    visualKit?: {
      photographyStyle?: string;
      artDirection?: string;
      bannedPatterns?: string[];
    };
  };
  businessId: string;
  ratio: string;
  hook?: string;
  caption?: string;
  prompt?: string;
  format?: string;
  imageBrief?: string;
  referenceUrls?: string[];
  variantCount?: number;
  /** Preferred image provider (`gemini` | `openai`). */
  provider?: ImageProvider | string | null;
}

export interface GeneratedImage {
  base64: string;
  mimeType: string;
  concept?: string;
}

export function composeImagePrompt(params: GenerateImageParams, conceptAngle?: string): string {
  const { brand, hook, caption, prompt, format, imageBrief } = params;
  const lines: string[] = [];

  lines.push(
    'Generate a high-quality, professional social media image for a brand post. ' +
      'No text, letters, watermarks, or logos in the image — clean visual only unless art direction says otherwise.'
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
    const kit = brand.visualKit;
    if (kit?.photographyStyle) lines.push(`Photography style: ${kit.photographyStyle}`);
    if (kit?.artDirection) lines.push(`Art direction: ${kit.artDirection}`);
    if (kit?.bannedPatterns?.length) {
      lines.push(`Avoid: ${kit.bannedPatterns.join(', ')}.`);
    }
  }

  if (imageBrief?.trim()) {
    lines.push('');
    lines.push(`Art direction override from the creator: ${imageBrief.trim()}`);
  }

  if (conceptAngle) {
    lines.push('');
    lines.push(`Concept angle for this variant: ${conceptAngle}`);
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

  if (params.referenceUrls?.length) {
    lines.push('');
    lines.push(
      `Reference context available (${params.referenceUrls.length} asset(s)) — match product/brand look where relevant.`
    );
  }

  lines.push('');
  lines.push(
    'Photorealistic or tasteful editorial style, strong composition, natural lighting, ' +
      'social-media ready. Avoid stocky/generic AI aesthetics.'
  );

  return lines.join('\n');
}

async function generateOneGemini(
  ai: GoogleGenAI,
  prompt: string,
  aspectRatio: string,
  concept?: string
): Promise<GeneratedImage> {
  const response = await ai.models.generateContent({
    model: GEMINI_IMAGE_MODEL,
    contents: prompt,
    config: {
      responseModalities: ['IMAGE'],
      imageConfig: { aspectRatio },
    },
  });

  const parts = response.candidates?.[0]?.content?.parts ?? [];
  for (const part of parts) {
    const inline = part.inlineData;
    if (inline?.data) {
      return {
        base64: inline.data,
        mimeType: inline.mimeType ?? 'image/png',
        concept,
      };
    }
  }
  throw new Error('No image returned from the model');
}

const VARIANT_ANGLES = [
  'Hero product / primary subject, centered, premium lighting',
  'Lifestyle context, environmental storytelling, softer depth of field',
  'Graphic / editorial crop with bold negative space for overlays',
  'Detail macro / texture-forward intimate frame',
];

/**
 * Generates on-brand image(s). Returns primary + optional variants.
 * Provider: `gemini` (default when available) or `openai` (gpt-image-1).
 */
export async function generateBrandImage(params: GenerateImageParams): Promise<{
  primary: GeneratedImage;
  variants: GeneratedImage[];
  promptUsed: string;
  provider: ImageProvider;
  model: string;
  costUsd: number;
}> {
  const provider = resolveImageProvider(params.provider);
  if (!provider) throw new Error('No image provider configured');

  const aspectRatio = RATIO_MAP[params.ratio] ?? '1:1';
  const count = Math.max(1, Math.min(4, params.variantCount ?? 1));
  const promptUsed = composeImagePrompt(params, VARIANT_ANGLES[0]);

  if (provider === 'openai') {
    const primary = await openAIGenerateImage({
      prompt: promptUsed,
      ratio: params.ratio,
      concept: VARIANT_ANGLES[0],
    });
    const variants: GeneratedImage[] = [];
    for (let i = 1; i < count; i += 1) {
      try {
        const angle = VARIANT_ANGLES[i % VARIANT_ANGLES.length];
        const prompt = composeImagePrompt(params, angle);
        variants.push(
          await openAIGenerateImage({ prompt, ratio: params.ratio, concept: angle })
        );
      } catch {
        // best-effort extras
      }
    }
    const imageCount = 1 + variants.length;
    return {
      primary,
      variants,
      promptUsed,
      provider: 'openai',
      model: OPENAI_IMAGE_MODEL,
      costUsd: OPENAI_IMAGE_COST_USD * imageCount,
    };
  }

  const apiKey = process.env.GEMINI_API_KEY;
  if (!apiKey) throw new Error('GEMINI_API_KEY not configured');

  const ai = new GoogleGenAI({ apiKey });
  const primary = await generateOneGemini(ai, promptUsed, aspectRatio, VARIANT_ANGLES[0]);

  const variants: GeneratedImage[] = [];
  for (let i = 1; i < count; i += 1) {
    try {
      const angle = VARIANT_ANGLES[i % VARIANT_ANGLES.length];
      const prompt = composeImagePrompt(params, angle);
      const img = await generateOneGemini(ai, prompt, aspectRatio, angle);
      variants.push(img);
    } catch {
      // best-effort extras
    }
  }

  const imageCount = 1 + variants.length;
  return {
    primary,
    variants,
    promptUsed,
    provider: 'gemini',
    model: GEMINI_IMAGE_MODEL,
    costUsd: IMAGE_COST_USD * imageCount,
  };
}
