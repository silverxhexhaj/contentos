-- ContentOS — voice example posts + client approval workflow
-- Applies via Supabase SQL editor or `supabase db push`.
-- Idempotent: safe to re-run.

-- "Best posts" voice bank, injected as few-shot examples into generations.
alter table business
  add column if not exists example_posts text[] not null default '{}';

-- Public token for the client review link (/review/<token>).
alter table business
  add column if not exists share_token text;

create unique index if not exists idx_business_share_token
  on business(share_token)
  where share_token is not null;

-- Client feedback left when "Request changes" is chosen on the review page.
alter table post
  add column if not exists feedback text;
