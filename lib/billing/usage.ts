// Usage + billing summary for the Billing & Usage page.
//
// `getUsageSummary` reads three sources the app already records:
//   - ai_usage_daily  → spend + request count (last 30 days)
//   - generation_run  → AI pipeline executions (last 30 days)
//   - subscription    → plan / status (from Stripe webhooks; 0011_billing.sql)
// Every query tolerates its table being absent (migrations 0003/0007/0011 may
// not be applied) — a missing-table error surfaces as zeros / defaults so the
// page never crashes on a fresh DB. The pure formatters below are unit-tested;
// the Supabase query path is integration-only.

import type { SupabaseClient } from '@supabase/supabase-js';

export interface UsageSummary {
  plan: string;
  status: string;
  spendUsd30d: number;
  requests30d: number;
  generations30d: number;
}

/** "Relation does not exist" — Postgres 42P01; PostgREST schema-cache misses. */
export function isMissingTableError(error: { code?: string } | null): boolean {
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    error?.code === 'PGRST204'
  );
}

/** ISO date (UTC) for `n` days ago — used for the 30-day windows. */
function daysAgoIso(days: number): string {
  return new Date(Date.now() - days * 24 * 60 * 60 * 1000).toISOString();
}

/** `YYYY-MM-DD` (UTC) for `n` days ago — ai_usage_daily keys on a `date`. */
function daysAgoDate(days: number): string {
  return daysAgoIso(days).slice(0, 10);
}

interface UsageDailyRow {
  spent_usd: number | string | null;
  request_count: number | null;
}

interface SubscriptionRow {
  plan: string | null;
  status: string | null;
}

/**
 * Aggregate the current user's 30-day usage plus their subscription plan.
 * Returns zeros / `free`+`inactive` defaults when any source table is missing.
 */
export async function getUsageSummary(
  supabase: SupabaseClient,
  userId: string
): Promise<UsageSummary> {
  const summary: UsageSummary = {
    plan: 'free',
    status: 'inactive',
    spendUsd30d: 0,
    requests30d: 0,
    generations30d: 0,
  };

  // --- ai_usage_daily: sum spend + request_count over the last 30 days ---
  {
    const { data, error } = await supabase
      .from('ai_usage_daily')
      .select('spent_usd, request_count')
      .eq('user_id', userId)
      .gte('usage_date', daysAgoDate(30));

    if (!error && data) {
      for (const row of data as UsageDailyRow[]) {
        summary.spendUsd30d += Number(row.spent_usd ?? 0) || 0;
        summary.requests30d += Number(row.request_count ?? 0) || 0;
      }
    } else if (error && !isMissingTableError(error)) {
      throw error;
    }
  }

  // --- generation_run: count rows in the last 30 days ---
  {
    const { count, error } = await supabase
      .from('generation_run')
      .select('id', { count: 'exact', head: true })
      .eq('user_id', userId)
      .gte('created_at', daysAgoIso(30));

    if (!error) {
      summary.generations30d = count ?? 0;
    } else if (!isMissingTableError(error)) {
      throw error;
    }
  }

  // --- subscription: plan + status (default free/inactive when absent) ---
  {
    const { data, error } = await supabase
      .from('subscription')
      .select('plan, status')
      .eq('user_id', userId)
      .maybeSingle();

    if (!error && data) {
      const row = data as SubscriptionRow;
      summary.plan = row.plan ?? 'free';
      summary.status = row.status ?? 'inactive';
    } else if (error && !isMissingTableError(error)) {
      // maybeSingle() returns no error for "no rows"; a real error other than
      // a missing table propagates.
      throw error;
    }
  }

  return summary;
}

/** Format a USD amount as `$1.23`. Non-finite / negative input reads as `$0.00`. */
export function formatUsd(n: number): string {
  const safe = Number.isFinite(n) && n > 0 ? n : 0;
  return `$${safe.toFixed(2)}`;
}

/** Human label for a plan id: `free` → `Free`, `pro` → `Pro`. */
export function planLabel(plan: string): string {
  if (!plan) return 'Free';
  return plan.charAt(0).toUpperCase() + plan.slice(1);
}
