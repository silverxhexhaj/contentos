-- ContentOS — media library (Phase 5 completion)
-- Adds the `media` table plus a public Storage bucket for uploaded assets.
-- Applies via Supabase SQL editor or `supabase db push`. Idempotent.

-- ---------------------------------------------------------------------------
-- media table
-- ---------------------------------------------------------------------------
create table if not exists media (
  id text primary key,
  user_id uuid not null references auth.users(id) on delete cascade,

  biz text,            -- business slug this asset is filed under
  kind text,           -- Image | Video | Product | Logo | Template | AI
  title text,
  tag text,            -- single short tag (auto-assigned by AI on upload)

  storage_path text,   -- object path within the `media` bucket
  url text,            -- public URL for rendering
  mime text,
  size_bytes bigint,

  created_at timestamptz not null default now()
);

create index if not exists idx_media_user on media(user_id);

alter table media enable row level security;

drop policy if exists "media_select_own" on media;
create policy "media_select_own" on media
  for select using (user_id = auth.uid());
drop policy if exists "media_insert_own" on media;
create policy "media_insert_own" on media
  for insert with check (user_id = auth.uid());
drop policy if exists "media_update_own" on media;
create policy "media_update_own" on media
  for update using (user_id = auth.uid()) with check (user_id = auth.uid());
drop policy if exists "media_delete_own" on media;
create policy "media_delete_own" on media
  for delete using (user_id = auth.uid());

-- ---------------------------------------------------------------------------
-- Storage bucket for uploaded assets (public read so <img> URLs resolve).
-- Objects are stored under a per-user folder: `<auth.uid()>/<file>`.
-- ---------------------------------------------------------------------------
insert into storage.buckets (id, name, public)
values ('media', 'media', true)
on conflict (id) do nothing;

-- Public read for rendering thumbnails.
drop policy if exists "media_objects_read" on storage.objects;
create policy "media_objects_read" on storage.objects
  for select using (bucket_id = 'media');

-- Authenticated users may write/delete only within their own uid folder.
drop policy if exists "media_objects_insert_own" on storage.objects;
create policy "media_objects_insert_own" on storage.objects
  for insert to authenticated
  with check (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_objects_update_own" on storage.objects;
create policy "media_objects_update_own" on storage.objects
  for update to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);

drop policy if exists "media_objects_delete_own" on storage.objects;
create policy "media_objects_delete_own" on storage.objects
  for delete to authenticated
  using (bucket_id = 'media' and (storage.foldername(name))[1] = auth.uid()::text);
