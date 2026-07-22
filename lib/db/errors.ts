// Shared Supabase/PostgREST error-classification helpers.
//
// Several call sites need to tell "the migration for this table/column hasn't
// run yet" apart from a real error, so they can degrade gracefully (empty
// list / default value / no-op) instead of throwing on a fresh DB.

/** "Relation does not exist" — Postgres 42P01; PostgREST schema-cache misses. */
export function isMissingTableError(error: { code?: string } | null): boolean {
  return (
    error?.code === '42P01' ||
    error?.code === 'PGRST205' ||
    error?.code === 'PGRST204'
  );
}

/**
 * "Column does not exist" until the relevant migration is applied — surfaced
 * as Postgres 42703 on reads and PostgREST PGRST204 (schema-cache miss) on
 * inserts/upserts.
 */
export function isMissingColumnError(error: { code?: string } | null): boolean {
  return error?.code === '42703' || error?.code === 'PGRST204';
}
