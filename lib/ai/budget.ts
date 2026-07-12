import type { SupabaseClient } from '@supabase/supabase-js';
import { createServiceClient } from '@/lib/db/supabase';

// Per-user daily spend guardrail, backed by the `ai_usage_daily` table
// (supabase/migrations/0003_ai_usage.sql). Unlike the process-wide monthly
// ceiling in client.ts (in-memory, resets per serverless instance, and OFF
// unless AI_MONTHLY_BUDGET_USD is set), this is DB-backed and defaults ON so
// a single account can't run up unbounded spend even with no config.
// Writes go through the service-role RPC only (see 0006_integrity_cleanup).

const DEFAULT_DAILY_LIMIT_USD = 2;

function dailyLimitUsd(): number {
  const raw = process.env.AI_DAILY_BUDGET_USD_PER_USER;
  const n = Number(raw);
  return Number.isFinite(n) && n > 0 ? n : DEFAULT_DAILY_LIMIT_USD;
}

function todayUtc(): string {
  return new Date().toISOString().slice(0, 10);
}

/** True when the calling user still has daily budget headroom. Fails open on
 *  DB errors — a lookup failure shouldn't block generation for infra hiccups,
 *  and the process-wide monthly ceiling remains as a backstop either way. */
export async function withinUserDailyBudget(supabase: SupabaseClient, userId: string): Promise<boolean> {
  const { data, error } = await supabase
    .from('ai_usage_daily')
    .select('spent_usd')
    .eq('user_id', userId)
    .eq('usage_date', todayUtc())
    .maybeSingle();

  if (error) {
    console.error('[ai:budget] usage lookup failed', error.message);
    return true;
  }

  const spent = typeof data?.spent_usd === 'number' ? data.spent_usd : 0;
  return spent < dailyLimitUsd();
}

/** Record a completed call's cost against the caller's daily total. */
export async function recordUserUsage(
  _supabase: SupabaseClient,
  costUsd: number,
  userId?: string
): Promise<void> {
  // Prefer explicit userId; fall back to reading from the request-scoped client
  // is not possible here — callers should pass user.id from requireUser().
  if (!userId) {
    console.error('[ai:budget] usage record skipped — user id required');
    return;
  }
  try {
    const admin = createServiceClient();
    const { error } = await admin.rpc('increment_ai_usage', {
      p_user_id: userId,
      p_cost: costUsd,
    });
    if (error) {
      console.error('[ai:budget] usage record failed', error.message);
    }
  } catch (err) {
    console.error('[ai:budget] usage record failed', err);
  }
}
