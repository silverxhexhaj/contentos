-- ContentOS — attach a generated/selected image URL to posts.
-- Lets a studio-created post carry its AI image through to the calendar,
-- library, and post drawer. Applies via Supabase SQL editor or
-- `supabase db push`. Idempotent.

alter table post add column if not exists image_url text;
