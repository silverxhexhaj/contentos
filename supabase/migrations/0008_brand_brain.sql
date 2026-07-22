-- ContentOS — Brand Brain: standing instructions + brand context box
-- Applies via Supabase SQL editor or `supabase db push`.
-- Idempotent: safe to re-run.

-- Standing rules applied to EVERY generation (e.g. "post Mon/Wed/Fri only").
alter table business
  add column if not exists instructions text[] not null default '{}';

-- Free-text "everything the AI should know about this brand", appended to
-- every generation's system prompt.
alter table business
  add column if not exists context_notes text;
