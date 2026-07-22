-- ContentOS — per-business posting slots (preferred posting times)
-- Applies via Supabase SQL editor or `supabase db push`.
-- Idempotent: safe to re-run.

-- Preferred posting times, "HH:MM" 24h, e.g. {08:00,12:00,17:00}. Empty means
-- "use the app defaults" — see lib/posts/slots.ts SLOT_DEFAULTS.
alter table business
  add column if not exists posting_slots text[] not null default '{}';
