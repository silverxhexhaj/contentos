// Shared Anthropic client + cost/usage guardrails for the AI routes.
//
// Three concerns live here so every route (generate / transform / score-idea /
// tag-media) behaves consistently:
//   1. Retries  — the SDK retries transient errors (429/5xx/network) with
//      exponential backoff; we bump the default and add a per-request timeout.
//   2. Usage    — every call's token usage is logged with an estimated USD cost.
//   3. Budget   — a best-effort spend ceiling. When the running total for the
//      current server process crosses AI_MONTHLY_BUDGET_USD, routes report that
//      AI is unavailable instead of spending more. (In-memory; resets on restart
//      / per serverless instance — a real deployment would back this with a DB.)

import Anthropic from '@anthropic-ai/sdk';

const DEFAULT_MAX_RETRIES = 3;
const DEFAULT_TIMEOUT_MS = 30_000;

/**
 * USD per million tokens, keyed by concrete model id. Used only to estimate
 * spend for logging/guardrails — keep in sync with pricing when models change.
 */
const PRICE_PER_MTOK: Record<string, { input: number; output: number }> = {
  'claude-opus-4-8': { input: 5, output: 25 },
  'claude-sonnet-5': { input: 3, output: 15 },
  'claude-haiku-4-5-20251001': { input: 1, output: 5 },
  'gpt-5.4': { input: 2.5, output: 15 },
  'gpt-4.1': { input: 2, output: 8 },
};

const DEFAULT_PRICE = { input: 3, output: 15 };

/** Process-wide running spend estimate (USD). Best-effort; see file header. */
let spentUsd = 0;

function budgetLimitUsd(): number | null {
  const raw = process.env.AI_MONTHLY_BUDGET_USD;
  if (!raw) return null;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : null;
}

/**
 * Anthropic client tuned for server routes: more retries than the SDK default
 * and a bounded per-request timeout so a hung upstream can't stall the route.
 */
export function createClient(): Anthropic {
  return new Anthropic({
    maxRetries: DEFAULT_MAX_RETRIES,
    timeout: DEFAULT_TIMEOUT_MS,
  });
}

export function estimateCostUsd(
  model: string,
  usage:
    | { input_tokens?: number; output_tokens?: number }
    | { prompt_tokens?: number; completion_tokens?: number }
    | undefined
): number {
  if (!usage) return 0;
  const price = PRICE_PER_MTOK[model] ?? DEFAULT_PRICE;
  const inputTokens =
    'input_tokens' in usage
      ? (usage.input_tokens ?? 0)
      : ((usage as { prompt_tokens?: number }).prompt_tokens ?? 0);
  const outputTokens =
    'output_tokens' in usage
      ? (usage.output_tokens ?? 0)
      : ((usage as { completion_tokens?: number }).completion_tokens ?? 0);
  return (inputTokens * price.input + outputTokens * price.output) / 1_000_000;
}

/**
 * True when there is still budget headroom (or no budget configured). Routes
 * should check this before calling the API and return an unavailable error when
 * it returns false.
 */
export function withinBudget(): boolean {
  const limit = budgetLimitUsd();
  if (limit === null) return true;
  return spentUsd < limit;
}

/** Record a completed call's usage: accumulate spend, log a one-line summary,
 *  and return the estimated cost so callers can also apply it to a per-user
 *  ledger (see lib/ai/budget.ts). */
export function recordUsage(
  route: string,
  model: string,
  usage: Anthropic.Usage | undefined
): number {
  return recordTokenUsage(route, model, usage);
}

/** Provider-neutral usage recorder (Anthropic or OpenAI token shapes). */
export function recordTokenUsage(
  route: string,
  model: string,
  usage:
    | { input_tokens?: number; output_tokens?: number }
    | { prompt_tokens?: number; completion_tokens?: number }
    | undefined
): number {
  const cost = estimateCostUsd(model, usage);
  spentUsd += cost;
  const limit = budgetLimitUsd();
  const input =
    usage && 'input_tokens' in usage
      ? (usage.input_tokens ?? 0)
      : ((usage as { prompt_tokens?: number } | undefined)?.prompt_tokens ?? 0);
  const output =
    usage && 'output_tokens' in usage
      ? (usage.output_tokens ?? 0)
      : ((usage as { completion_tokens?: number } | undefined)?.completion_tokens ?? 0);
  console.info(
    `[ai:${route}] model=${model} in=${input} out=${output} ` +
      `cost=$${cost.toFixed(4)} total=$${spentUsd.toFixed(4)}${limit !== null ? `/${limit}` : ''}`
  );
  return cost;
}

/** Testing/introspection hook. */
export function spentSoFarUsd(): number {
  return spentUsd;
}
