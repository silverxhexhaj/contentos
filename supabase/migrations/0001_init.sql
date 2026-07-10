-- ContentOS — initial schema (slug-based model)
-- Applies via Supabase SQL editor or `supabase db push`.
-- Idempotent: safe to re-run.

create extension if not exists "pgcrypto";

-- ---------------------------------------------------------------------------
-- updated_at maintenance trigger (defined once, attached to business + post)
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- ---------------------------------------------------------------------------
-- business
-- ---------------------------------------------------------------------------
create table if not exists business (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,

  slug text not null,
  name text not null,
  short_code text,
  brand_color text,
  industry text,
  website text,
  handle text,
  followers text,

  summary text,
  mission text,
  writing_style text,

  tones text[] not null default '{}',
  keywords_use text[] not null default '{}',
  keywords_avoid text[] not null default '{}',
  ctas text[] not null default '{}',

  colors text[] not null default '{}',
  font text,

  audiences jsonb not null default '[]',       -- [{name, description}]
  hashtag_groups jsonb not null default '[]',  -- [{name, tags}]
  pillars jsonb not null default '[]',         -- [{name, pct}]
  offers jsonb not null default '[]',          -- [{name, description, status}]
  default_prompts text[] not null default '{}',
  accounts jsonb not null default '[]',        -- [{platform, handle, followers}]

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),

  unique (user_id, slug)
);

drop trigger if exists business_set_updated_at on business;
create trigger business_set_updated_at
before update on business
for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- post
-- ---------------------------------------------------------------------------
create table if not exists post (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  biz text not null, -- business slug
  pl text,
  type text,
  status text,
  day int,
  time text,
  title text,
  hook text,
  caption text,
  hashtags text[] not null default '{}',
  cta text,
  camp text,
  er text,
  reach text,

  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

drop trigger if exists post_set_updated_at on post;
create trigger post_set_updated_at
before update on post
for each row execute function set_updated_at();

create index if not exists idx_post_user on post(user_id);

-- ---------------------------------------------------------------------------
-- idea
-- ---------------------------------------------------------------------------
create table if not exists idea (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  biz text,
  kind text,
  text text,
  src text,
  score int,
  fmt text,
  angle text,

  created_at timestamptz not null default now()
);

create index if not exists idx_idea_user on idea(user_id);

-- ---------------------------------------------------------------------------
-- Row Level Security
-- ---------------------------------------------------------------------------
alter table business enable row level security;
alter table post enable row level security;
alter table idea enable row level security;

-- business: owner-only CRUD
drop policy if exists "business_select_own" on business;
create policy "business_select_own" on business
  for select using (user_id = auth.uid());
drop policy if exists "business_insert_own" on business;
create policy "business_insert_own" on business
  for insert with check (user_id = auth.uid());
drop policy if exists "business_update_own" on business;
create policy "business_update_own" on business
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "business_delete_own" on business;
create policy "business_delete_own" on business
  for delete using (user_id = auth.uid());

-- post: owner-only CRUD
drop policy if exists "post_select_own" on post;
create policy "post_select_own" on post
  for select using (user_id = auth.uid());
drop policy if exists "post_insert_own" on post;
create policy "post_insert_own" on post
  for insert with check (user_id = auth.uid());
drop policy if exists "post_update_own" on post;
create policy "post_update_own" on post
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "post_delete_own" on post;
create policy "post_delete_own" on post
  for delete using (user_id = auth.uid());

-- idea: owner-only CRUD
drop policy if exists "idea_select_own" on idea;
create policy "idea_select_own" on idea
  for select using (user_id = auth.uid());
drop policy if exists "idea_insert_own" on idea;
create policy "idea_insert_own" on idea
  for insert with check (user_id = auth.uid());
drop policy if exists "idea_update_own" on idea;
create policy "idea_update_own" on idea
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "idea_delete_own" on idea;
create policy "idea_delete_own" on idea
  for delete using (user_id = auth.uid());
