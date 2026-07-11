-- ContentOS — per-user daily AI spend guardrail (Phase 6 hardening)
-- Tracks estimated USD spend per user per UTC day so /api/ai/* routes can cap
-- an individual account's usage, independent of the process-wide monthly
-- ceiling in lib/ai/client.ts. Applies via Supabase SQL editor or
-- `supabase db push`. Idempotent.

create table if not exists ai_usage_daily (
  user_id uuid not null references auth.users(id) on delete cascade,
  usage_date date not null,
  spent_usd numeric not null default 0,
  request_count integer not null default 0,
  updated_at timestamptz not null default now(),
  primary key (user_id, usage_date)
);

create index if not exists idx_ai_usage_daily_user on ai_usage_daily(user_id, usage_date);

alter table ai_usage_daily enable row level security;

-- Users may read their own usage row (e.g. to show "X of $Y used today" in
-- the UI later). All writes go through increment_ai_usage() below.
drop policy if exists "ai_usage_select_own" on ai_usage_daily;
create policy "ai_usage_select_own" on ai_usage_daily
  for select using (user_id = auth.uid());

-- Atomic upsert-increment, callable by the authenticated role via RPC from a
-- request-scoped (RLS) Supabase client. security definer lets it write past
-- the table's read-only RLS policy; auth.uid() binds the write to the
-- caller's own session so no user can inflate/reset another's usage.
create or replace function increment_ai_usage(p_cost numeric)
returns table(spent_usd numeric, request_count integer)
language plpgsql
security definer
set search_path = public
as $$
declare
  v_user_id uuid := auth.uid();
begin
  if v_user_id is null then
    raise exception 'Not authenticated';
  end if;

  return query
  insert into ai_usage_daily (user_id, usage_date, spent_usd, request_count)
  values (v_user_id, (now() at time zone 'utc')::date, greatest(p_cost, 0), 1)
  on conflict (user_id, usage_date)
  do update set
    spent_usd = ai_usage_daily.spent_usd + greatest(excluded.spent_usd, 0),
    request_count = ai_usage_daily.request_count + 1,
    updated_at = now()
  returning ai_usage_daily.spent_usd, ai_usage_daily.request_count;
end;
$$;

grant execute on function increment_ai_usage(numeric) to authenticated;
