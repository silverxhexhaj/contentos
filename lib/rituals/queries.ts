// Ritual persistence helpers (Supabase client passed in).
//
// Every read/write tolerates migration 0010 being absent: a missing-table
// error (Postgres 42P01 / PostgREST PGRST205 / PGRST204) surfaces as an empty
// list (reads) or a thrown MissingRitualTableError the callers convert into a
// no-op + toast (writes), so the app never crashes on a fresh DB.

import type { SupabaseClient } from '@supabase/supabase-js';

export interface RitualRecord {
  id: string;
  biz: string;
  type: string;
  enabled: boolean;
  config: Record<string, unknown>;
  createdAt: string;
  updatedAt: string;
}

export interface RitualRunRecord {
  id: string;
  ritualType: string;
  biz: string;
  status: 'ok' | 'noop' | 'failed';
  summary: string | null;
  detail: Record<string, unknown>;
  createdAt: string;
}

export interface RitualRunInput {
  ritualType: string;
  biz: string;
  status: 'ok' | 'noop' | 'failed';
  summary?: string | null;
  detail?: Record<string, unknown>;
}

interface RitualRow {
  id: string;
  biz: string;
  type: string;
  enabled: boolean;
  config: Record<string, unknown> | null;
  created_at: string;
  updated_at: string;
}

interface RitualRunRow {
  id: string;
  ritual_type: string;
  biz: string;
  status: string;
  summary: string | null;
  detail: Record<string, unknown> | null;
  created_at: string;
}

/** Thrown when migration 0010 hasn't been applied. */
export class MissingRitualTableError extends Error {
  constructor(message = 'Rituals tables are not available yet') {
    super(message);
    this.name = 'MissingRitualTableError';
  }
}

/** "Relation does not exist" — Postgres 42P01; PostgREST schema-cache misses. */
export function isMissingTableError(error: { code?: string } | null): boolean {
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    error?.code === 'PGRST204'
  );
}

function mapRitual(row: RitualRow): RitualRecord {
  return {
    id: row.id,
    biz: row.biz ?? '',
    type: row.type,
    enabled: Boolean(row.enabled),
    config: row.config ?? {},
    createdAt: row.created_at,
    updatedAt: row.updated_at,
  };
}

function mapRun(row: RitualRunRow): RitualRunRecord {
  const status = row.status === 'noop' || row.status === 'failed' ? row.status : 'ok';
  return {
    id: row.id,
    ritualType: row.ritual_type,
    biz: row.biz ?? '',
    status,
    summary: row.summary,
    detail: row.detail ?? {},
    createdAt: row.created_at,
  };
}

/** All ritual configs for the user. Empty list when the table is absent. */
export async function listRituals(
  supabase: SupabaseClient,
  userId: string
): Promise<RitualRecord[]> {
  const { data, error } = await supabase
    .from('ritual')
    .select('*')
    .eq('user_id', userId);

  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return ((data ?? []) as RitualRow[]).map(mapRitual);
}

/** Insert or update a ritual config keyed by (user_id, biz, type). */
export async function upsertRitual(
  supabase: SupabaseClient,
  userId: string,
  input: { biz?: string; type: string; enabled: boolean; config?: Record<string, unknown> }
): Promise<RitualRecord> {
  const row = {
    user_id: userId,
    biz: input.biz ?? '',
    type: input.type,
    enabled: input.enabled,
    config: input.config ?? {},
  };
  const { data, error } = await supabase
    .from('ritual')
    .upsert(row, { onConflict: 'user_id,biz,type' })
    .select('*')
    .single();

  if (error) {
    if (isMissingTableError(error)) throw new MissingRitualTableError();
    throw error;
  }
  return mapRitual(data as RitualRow);
}

/** Append a run to the activity log. Swallows missing-table errors (no-op). */
export async function insertRitualRun(
  supabase: SupabaseClient,
  userId: string,
  run: RitualRunInput
): Promise<RitualRunRecord | null> {
  const row = {
    user_id: userId,
    ritual_type: run.ritualType,
    biz: run.biz ?? '',
    status: run.status,
    summary: run.summary ?? null,
    detail: run.detail ?? {},
  };
  const { data, error } = await supabase
    .from('ritual_run')
    .insert(row)
    .select('*')
    .single();

  if (error) {
    if (isMissingTableError(error)) return null;
    throw error;
  }
  return mapRun(data as RitualRunRow);
}

/** Recent runs newest-first. Empty list when the table is absent. */
export async function listRitualRuns(
  supabase: SupabaseClient,
  userId: string,
  limit = 30
): Promise<RitualRunRecord[]> {
  const { data, error } = await supabase
    .from('ritual_run')
    .select('*')
    .eq('user_id', userId)
    .order('created_at', { ascending: false })
    .limit(limit);

  if (error) {
    if (isMissingTableError(error)) return [];
    throw error;
  }
  return ((data ?? []) as RitualRunRow[]).map(mapRun);
}
