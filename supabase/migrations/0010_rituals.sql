-- ContentOS — Rituals framework
-- `ritual` holds one config row per (user, biz, type); `ritual_run` is the
-- append-only System Activity log written on every execution.
-- `biz` uses `'' ` (empty string) for account-level rows so the unique index
-- has no nullable column.
-- Idempotent: safe to re-run.

-- ---------------------------------------------------------------------------
-- ritual — enable/config for one ritual type, per business (or account-level)
-- ---------------------------------------------------------------------------
create table if not exists ritual (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  biz text not null default '',
  type text not null,
  enabled boolean not null default false,
  config jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);
create unique index if not exists idx_ritual_user_biz_type on ritual(user_id, biz, type);

drop trigger if exists ritual_set_updated_at on ritual;
create trigger ritual_set_updated_at
before update on ritual
for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- ritual_run — append-only activity log of ritual executions
-- ---------------------------------------------------------------------------
create table if not exists ritual_run (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  ritual_type text not null,
  biz text not null default '',
  status text not null default 'ok',           -- 'ok' | 'noop' | 'failed'
  summary text,
  detail jsonb not null default '{}',
  created_at timestamptz not null default now()
);
create index if not exists idx_ritual_run_user_created on ritual_run(user_id, created_at desc);

-- ---------------------------------------------------------------------------
-- RLS — owner-only, mirroring 0007_content_packages.sql
-- ---------------------------------------------------------------------------
alter table ritual enable row level security;
alter table ritual_run enable row level security;

drop policy if exists "ritual_select_own" on ritual;
create policy "ritual_select_own" on ritual
  for select using (user_id = (select auth.uid()));
drop policy if exists "ritual_insert_own" on ritual;
create policy "ritual_insert_own" on ritual
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "ritual_update_own" on ritual;
create policy "ritual_update_own" on ritual
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "ritual_delete_own" on ritual;
create policy "ritual_delete_own" on ritual
  for delete using (user_id = (select auth.uid()));

drop policy if exists "ritual_run_select_own" on ritual_run;
create policy "ritual_run_select_own" on ritual_run
  for select using (user_id = (select auth.uid()));
drop policy if exists "ritual_run_insert_own" on ritual_run;
create policy "ritual_run_insert_own" on ritual_run
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "ritual_run_update_own" on ritual_run;
create policy "ritual_run_update_own" on ritual_run
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "ritual_run_delete_own" on ritual_run;
create policy "ritual_run_delete_own" on ritual_run
  for delete using (user_id = (select auth.uid()));
