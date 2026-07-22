-- ContentOS — content packages (output-first model)
-- Parent package + platform items + versions + generation runs + review events.
-- Existing `post` remains the schedulable/publishable projection.
-- Idempotent: safe to re-run.

-- ---------------------------------------------------------------------------
-- content_package — one brief → complete deliverable
-- ---------------------------------------------------------------------------
create table if not exists content_package (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  biz text not null,
  title text,
  brief text,
  format text,
  objective text,
  audience text,
  language text,
  tone text,
  campaign text,
  status text not null default 'draft',
  skill text,
  package_json jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  constraint content_package_user_biz_fkey
    foreign key (user_id, biz)
    references business(user_id, slug)
    on update cascade
    on delete cascade
);

create index if not exists idx_content_package_user_biz
  on content_package(user_id, biz);
create index if not exists idx_content_package_status
  on content_package(user_id, status);

drop trigger if exists content_package_set_updated_at on content_package;
create trigger content_package_set_updated_at
before update on content_package
for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- content_item — one platform-specific artifact inside a package
-- ---------------------------------------------------------------------------
create table if not exists content_item (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references content_package(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  platform text not null,
  item_type text not null default 'post',
  post_id text references post(id) on delete set null,
  payload jsonb not null default '{}',
  image_url text,
  sort_order int not null default 0,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create index if not exists idx_content_item_package
  on content_item(package_id);
create index if not exists idx_content_item_post
  on content_item(post_id);

drop trigger if exists content_item_set_updated_at on content_item;
create trigger content_item_set_updated_at
before update on content_item
for each row execute function set_updated_at();

-- ---------------------------------------------------------------------------
-- content_version — immutable snapshots for review / regenerate history
-- ---------------------------------------------------------------------------
create table if not exists content_version (
  id uuid primary key default gen_random_uuid(),
  package_id uuid not null references content_package(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  version_num int not null default 1,
  snapshot jsonb not null default '{}',
  source text not null default 'generate',
  created_at timestamptz not null default now(),
  unique (package_id, version_num)
);

create index if not exists idx_content_version_package
  on content_version(package_id, version_num desc);

-- ---------------------------------------------------------------------------
-- generation_run — traceable AI pipeline executions
-- ---------------------------------------------------------------------------
create table if not exists generation_run (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  package_id uuid references content_package(id) on delete set null,
  biz text,
  route text not null,
  model text,
  status text not null default 'pending',
  input jsonb not null default '{}',
  output jsonb,
  error text,
  cost_usd numeric(12, 6) not null default 0,
  latency_ms int,
  created_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_generation_run_user
  on generation_run(user_id, created_at desc);
create index if not exists idx_generation_run_package
  on generation_run(package_id);

-- ---------------------------------------------------------------------------
-- review_event — granular client feedback (copy / image / slide)
-- ---------------------------------------------------------------------------
create table if not exists review_event (
  id uuid primary key default gen_random_uuid(),
  package_id uuid references content_package(id) on delete cascade,
  post_id text references post(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  biz text not null,
  target_kind text not null default 'package',
  target_id text,
  action text not null,
  comment text,
  created_at timestamptz not null default now()
);

create index if not exists idx_review_event_package
  on review_event(package_id, created_at desc);
create index if not exists idx_review_event_post
  on review_event(post_id);

-- ---------------------------------------------------------------------------
-- Link posts back to their package (optional projection)
-- ---------------------------------------------------------------------------
alter table post add column if not exists package_id uuid
  references content_package(id) on delete set null;
alter table post add column if not exists package_item_id uuid
  references content_item(id) on delete set null;

create index if not exists idx_post_package on post(package_id);

-- ---------------------------------------------------------------------------
-- Brand visual kit fields on business
-- ---------------------------------------------------------------------------
alter table business add column if not exists visual_kit jsonb not null default '{}';
alter table business add column if not exists logo_url text;
alter table business add column if not exists reference_media_ids text[] not null default '{}';

-- ---------------------------------------------------------------------------
-- Workspace / agency roles (minimal)
-- ---------------------------------------------------------------------------
create table if not exists workspace (
  id uuid primary key default gen_random_uuid(),
  name text not null,
  owner_id uuid not null references auth.users(id) on delete cascade,
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now()
);

create table if not exists workspace_member (
  workspace_id uuid not null references workspace(id) on delete cascade,
  user_id uuid not null references auth.users(id) on delete cascade,
  role text not null default 'editor'
    check (role in ('owner', 'editor', 'viewer')),
  created_at timestamptz not null default now(),
  primary key (workspace_id, user_id)
);

alter table business add column if not exists workspace_id uuid
  references workspace(id) on delete set null;

-- ---------------------------------------------------------------------------
-- Publish jobs (one adapter at a time)
-- ---------------------------------------------------------------------------
create table if not exists publish_job (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  post_id text not null references post(id) on delete cascade,
  platform text not null,
  status text not null default 'queued',
  provider_ref text,
  error text,
  payload jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  completed_at timestamptz
);

create index if not exists idx_publish_job_user
  on publish_job(user_id, created_at desc);
create index if not exists idx_publish_job_post
  on publish_job(post_id);

drop trigger if exists publish_job_set_updated_at on publish_job;
create trigger publish_job_set_updated_at
before update on publish_job
for each row execute function set_updated_at();

create table if not exists platform_account (
  id uuid primary key default gen_random_uuid(),
  user_id uuid not null references auth.users(id) on delete cascade,
  biz text not null,
  platform text not null,
  handle text,
  access_token_enc text,
  refresh_token_enc text,
  expires_at timestamptz,
  meta jsonb not null default '{}',
  created_at timestamptz not null default now(),
  updated_at timestamptz not null default now(),
  unique (user_id, biz, platform)
);

-- ---------------------------------------------------------------------------
-- RLS
-- ---------------------------------------------------------------------------
alter table content_package enable row level security;
alter table content_item enable row level security;
alter table content_version enable row level security;
alter table generation_run enable row level security;
alter table review_event enable row level security;
alter table workspace enable row level security;
alter table workspace_member enable row level security;
alter table publish_job enable row level security;
alter table platform_account enable row level security;

drop policy if exists "content_package_select_own" on content_package;
create policy "content_package_select_own" on content_package
  for select using (user_id = (select auth.uid()));
drop policy if exists "content_package_insert_own" on content_package;
create policy "content_package_insert_own" on content_package
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "content_package_update_own" on content_package;
create policy "content_package_update_own" on content_package
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "content_package_delete_own" on content_package;
create policy "content_package_delete_own" on content_package
  for delete using (user_id = (select auth.uid()));

drop policy if exists "content_item_select_own" on content_item;
create policy "content_item_select_own" on content_item
  for select using (user_id = (select auth.uid()));
drop policy if exists "content_item_insert_own" on content_item;
create policy "content_item_insert_own" on content_item
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "content_item_update_own" on content_item;
create policy "content_item_update_own" on content_item
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "content_item_delete_own" on content_item;
create policy "content_item_delete_own" on content_item
  for delete using (user_id = (select auth.uid()));

drop policy if exists "content_version_select_own" on content_version;
create policy "content_version_select_own" on content_version
  for select using (user_id = (select auth.uid()));
drop policy if exists "content_version_insert_own" on content_version;
create policy "content_version_insert_own" on content_version
  for insert with check (user_id = (select auth.uid()));

drop policy if exists "generation_run_select_own" on generation_run;
create policy "generation_run_select_own" on generation_run
  for select using (user_id = (select auth.uid()));
drop policy if exists "generation_run_insert_own" on generation_run;
create policy "generation_run_insert_own" on generation_run
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "generation_run_update_own" on generation_run;
create policy "generation_run_update_own" on generation_run
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "review_event_select_own" on review_event;
create policy "review_event_select_own" on review_event
  for select using (user_id = (select auth.uid()));
drop policy if exists "review_event_insert_own" on review_event;
create policy "review_event_insert_own" on review_event
  for insert with check (user_id = (select auth.uid()));

drop policy if exists "workspace_select_member" on workspace;
create policy "workspace_select_member" on workspace
  for select using (
    owner_id = (select auth.uid())
    or exists (
      select 1 from workspace_member m
      where m.workspace_id = workspace.id and m.user_id = (select auth.uid())
    )
  );
drop policy if exists "workspace_insert_own" on workspace;
create policy "workspace_insert_own" on workspace
  for insert with check (owner_id = (select auth.uid()));
drop policy if exists "workspace_update_own" on workspace;
create policy "workspace_update_own" on workspace
  for update using (owner_id = (select auth.uid())) with check (owner_id = (select auth.uid()));

drop policy if exists "workspace_member_select" on workspace_member;
create policy "workspace_member_select" on workspace_member
  for select using (
    user_id = (select auth.uid())
    or exists (
      select 1 from workspace w
      where w.id = workspace_member.workspace_id and w.owner_id = (select auth.uid())
    )
  );
drop policy if exists "workspace_member_owner_write" on workspace_member;
create policy "workspace_member_owner_write" on workspace_member
  for all using (
    exists (
      select 1 from workspace w
      where w.id = workspace_member.workspace_id and w.owner_id = (select auth.uid())
    )
  )
  with check (
    exists (
      select 1 from workspace w
      where w.id = workspace_member.workspace_id and w.owner_id = (select auth.uid())
    )
  );

drop policy if exists "publish_job_select_own" on publish_job;
create policy "publish_job_select_own" on publish_job
  for select using (user_id = (select auth.uid()));
drop policy if exists "publish_job_insert_own" on publish_job;
create policy "publish_job_insert_own" on publish_job
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "publish_job_update_own" on publish_job;
create policy "publish_job_update_own" on publish_job
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));

drop policy if exists "platform_account_select_own" on platform_account;
create policy "platform_account_select_own" on platform_account
  for select using (user_id = (select auth.uid()));
drop policy if exists "platform_account_insert_own" on platform_account;
create policy "platform_account_insert_own" on platform_account
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "platform_account_update_own" on platform_account;
create policy "platform_account_update_own" on platform_account
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "platform_account_delete_own" on platform_account;
create policy "platform_account_delete_own" on platform_account
  for delete using (user_id = (select auth.uid()));
