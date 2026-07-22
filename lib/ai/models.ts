// Maps Create Studio UI model labels to provider + concrete model ids.

export type TextProvider = 'anthropic' | 'openai';

export interface ResolvedModel {
  provider: TextProvider;
  /** Provider-native model id sent to the API. */
  modelId: string;
  uiLabel: string;
}

const MODEL_MAP: Record<string, ResolvedModel> = {
  'Claude Sonnet 4.5': {
    provider: 'anthropic',
    modelId: 'claude-sonnet-5',
    uiLabel: 'Claude Sonnet 4.5',
  },
  'Claude Opus 4.5': {
    provider: 'anthropic',
    modelId: 'claude-opus-4-8',
    uiLabel: 'Claude Opus 4.5',
  },
  'GPT-5.4': {
    provider: 'openai',
    modelId: 'gpt-5.4',
    uiLabel: 'GPT-5.4',
  },
  'GPT-4.1': {
    provider: 'openai',
    modelId: 'gpt-4.1',
    uiLabel: 'GPT-4.1',
  },
};

const DEFAULT_ANTHROPIC = MODEL_MAP['Claude Sonnet 4.5'];
const DEFAULT_OPENAI = MODEL_MAP['GPT-5.4'];

/** UI labels shown in the Create Studio model picker. */
export const TEXT_MODEL_OPTIONS = Object.keys(MODEL_MAP);

export type ImageProvider = 'gemini' | 'openai';

export const IMAGE_PROVIDER_OPTIONS: Array<{ id: ImageProvider; label: string }> = [
  { id: 'gemini', label: 'Gemini' },
  { id: 'openai', label: 'ChatGPT Image' },
];

export const OPENAI_IMAGE_MODEL = 'gpt-image-1';
export const GEMINI_IMAGE_MODEL = 'gemini-2.5-flash-image';

/**
 * Resolves a UI-facing model label to a provider + model id.
 * Falls back to whichever text provider has a key configured.
 */
export function resolveModel(uiLabel: string): ResolvedModel {
  if (uiLabel && MODEL_MAP[uiLabel]) return MODEL_MAP[uiLabel];
  if (hasAnthropicKey()) return DEFAULT_ANTHROPIC;
  if (hasOpenAIKey()) return DEFAULT_OPENAI;
  return DEFAULT_ANTHROPIC;
}

export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}

export function hasOpenAIKey(): boolean {
  return Boolean(process.env.OPENAI_API_KEY);
}

/** True when at least one text provider is configured. */
export function hasTextProvider(): boolean {
  return hasAnthropicKey() || hasOpenAIKey();
}

export function hasGeminiKey(): boolean {
  return Boolean(process.env.GEMINI_API_KEY);
}

export function hasImageProvider(): boolean {
  return hasGeminiKey() || hasOpenAIKey();
}

/** Prefer requested image provider when its key exists; else fall back. */
export function resolveImageProvider(requested?: string | null): ImageProvider | null {
  const want = requested === 'openai' || requested === 'gemini' ? requested : null;
  if (want === 'openai' && hasOpenAIKey()) return 'openai';
  if (want === 'gemini' && hasGeminiKey()) return 'gemini';
  if (hasGeminiKey()) return 'gemini';
  if (hasOpenAIKey()) return 'openai';
  return null;
}
