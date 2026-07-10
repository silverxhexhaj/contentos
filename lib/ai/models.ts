// Maps Create Studio UI model labels to Anthropic model ids.
// V1 only calls Anthropic — non-Anthropic labels fall back to our default.

const MODEL_MAP: Record<string, string> = {
  'Claude Opus 4.5': 'claude-opus-4-8',
  'Claude Sonnet 4.5': 'claude-sonnet-5',
};

const DEFAULT_MODEL = 'claude-sonnet-5';

/**
 * Resolves a UI-facing model label (e.g. "Claude Sonnet 4.5", "GPT-5") to a
 * concrete Anthropic model id. Unknown / non-Anthropic labels fall back to
 * the default Anthropic model since V1 only calls Anthropic.
 */
export function resolveModel(uiLabel: string): string {
  if (!uiLabel) return DEFAULT_MODEL;
  return MODEL_MAP[uiLabel] ?? DEFAULT_MODEL;
}

/**
 * Whether an Anthropic API key is configured in the environment. Server
 * routes use this to decide between calling the real API and falling back
 * to canned seed data for local/demo use.
 */
export function hasAnthropicKey(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY);
}
