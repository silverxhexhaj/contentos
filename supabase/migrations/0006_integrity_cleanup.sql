-- ContentOS — demo cleanup, ownership FKs, and security hardening
-- Idempotent where practical. Reconciles live schema that had empty migration history.

-- ---------------------------------------------------------------------------
-- 1) Guarded demo-data cleanup (exact fingerprints only)
-- Posts were re-keyed to UUIDs on seed, so match on content fields.
-- ---------------------------------------------------------------------------
with seed_posts as (
  select * from (values
    ('vento','ig','Reel','09:30','scheduled','Kafeja e parë e mëngjesit — rituali që s''ndryshon','July Roast Drop'),
    ('vento','ig','Carousel','10:00','published','Behind the roast: single-origin Ethiopia',''),
    ('vento','fb','Post','11:00','scheduled','Si ta ruani freskinë e kafesë në shtëpi',''),
    ('vento','ig','Story','09:00','ready','Subscriber story: mëngjesi i Andit',''),
    ('vento','tt','Reel','18:00','draft','3 gabime që bëni me espresson',''),
    ('vento','ig','Post','09:30','scheduled','July roast drop — Yirgacheffe','July Roast Drop'),
    ('vento','yt','Short','12:00','scheduled','Weekend brew guide: V60 në 3 minuta',''),
    ('vento','ig','Story','17:00','draft','Pas skenave: dita e pjekjes',''),
    ('vento','ig','Post','09:00','failed','Espresso quiz: sa e njeh kafënë?',''),
    ('limited','li','Post','12:00','scheduled','How we ship AI agents for clients in 2 weeks','Agency Authority'),
    ('limited','li','Carousel','10:00','ready','Case study: 3× content output for a DTC brand','Agency Authority'),
    ('limited','x','Thread','16:00','published','The agency stack we actually use in 2026',''),
    ('limited','li','Post','09:00','scheduled','We''re hiring: senior brand designer',''),
    ('limited','li','Post','11:30','draft','Client onboarding, fully automated',''),
    ('limited','x','Post','15:00','scheduled','What GPT-5 changed for our internal workflows','Agency Authority'),
    ('amvisa','tt','Short','17:45','draft','5 vegla kuzhine nën €30 që kursejnë kohë','Summer Refresh'),
    ('amvisa','yt','Short','14:00','scheduled','Blender showdown: 3 modele në test',''),
    ('amvisa','fb','Post','10:00','scheduled','Hekurosje pa stres: udhëzuesi i plotë',''),
    ('amvisa','ig','Carousel','12:00','scheduled','Summer kitchen refresh — java e ofertave','Summer Refresh'),
    ('amvisa','ig','Reel','18:30','draft','Para & pas: organizimi i kuzhinës',''),
    ('amvisa','fb','Post','11:00','idea','Personal care picks për mamatë e zëna','Summer Refresh'),
    ('personal','x','Thread','09:00','published','Building 3 businesses with AI — what I actually learned',''),
    ('personal','li','Post','08:30','scheduled','Nga kafeja te AI: pse ndërtoj në publik',''),
    ('personal','yt','Short','13:00','draft','My content system, explained in 90 seconds',''),
    ('personal','li','Post','09:00','idea','One year of building in public — numbers inside',''),
    ('personal','ig','Carousel','20:00','progress','My 5 rules for AI content — carousel','')
  ) as t(biz, pl, type, time, status, title, camp)
)
delete from post p
using seed_posts s
where p.biz = s.biz
  and coalesce(p.pl, '') = s.pl
  and coalesce(p.type, '') = s.type
  and coalesce(p.time, '') = s.time
  and coalesce(p.status, '') = s.status
  and coalesce(p.title, '') = s.title
  and coalesce(p.camp, '') = s.camp;

with seed_ideas as (
  select * from (values
    ('note','Unboxing e abonimit të parë Vento — reaksioni i vërtetë','Quick note · yesterday',86,'vento','Reel','POV unboxing me zë origjinal'),
    ('voice','Voice note — the first client who said no','Voice memo · 0:42',91,'personal','LinkedIn post','Vulnerable storytelling, lesson at the end'),
    ('note','Testimonial nga Elira — blenderi pas 3 muajsh','WhatsApp · last week',88,'amvisa','Post','Social proof me foto reale'),
    ('note','Seria "Fuel your focus" — kafe × produktivitet','Quick note · 3d ago',82,'vento','Carousel','Edukim + ritual, 5 pjesë'),
    ('doc','2026 half-year reflections — numbers + lessons','Notes doc · 1w ago',80,'personal','X thread','Transparent numbers build trust'),
    ('url','Thread on pricing psychology — adapt for agency offers','x.com/… · saved 2d ago',78,'limited','X thread','Price anchoring për shërbime'),
    ('shot','Kitchen organization trend — #restockasmr','Screenshot · TikTok',74,'amvisa','Short','Restock ASMR me produktet tona'),
    ('url','HBR piece on AI content ops — hot take material','hbr.org/… · saved 4d ago',69,'limited','LinkedIn post','Contrarian take on the headline')
  ) as t(kind, text, src, score, biz, fmt, angle)
)
delete from idea i
using seed_ideas s
where i.biz = s.biz
  and i.text = s.text
  and i.score = s.score
  and coalesce(i.kind, '') = s.kind
  and coalesce(i.src, '') = s.src
  and coalesce(i.fmt, '') = s.fmt
  and coalesce(i.angle, '') = s.angle;

-- Delete exact demo businesses only when they have no remaining dependents.
delete from business b
where b.slug in ('vento', 'limited', 'amvisa', 'personal')
  and b.name in ('Vento Caffè', 'LimitedLabs', 'Amvisa', 'Silver Xhexhaj')
  and not exists (
    select 1 from post p where p.user_id = b.user_id and p.biz = b.slug
  )
  and not exists (
    select 1 from idea i where i.user_id = b.user_id and i.biz = b.slug
  )
  and not exists (
    select 1 from media m where m.user_id = b.user_id and m.biz = b.slug
  );

-- ---------------------------------------------------------------------------
-- 2) Require business assignment + ownership FKs
-- ---------------------------------------------------------------------------
-- Orphans cannot receive the FK; reassign is unsafe — delete orphans only.
delete from post p
where not exists (
  select 1 from business b where b.user_id = p.user_id and b.slug = p.biz
);

delete from idea i
where i.biz is null
   or not exists (
     select 1 from business b where b.user_id = i.user_id and b.slug = i.biz
   );

delete from media m
where m.biz is null
   or not exists (
     select 1 from business b where b.user_id = m.user_id and b.slug = m.biz
   );

alter table post alter column biz set not null;
alter table idea alter column biz set not null;
alter table media alter column biz set not null;

create index if not exists idx_post_user_biz on post(user_id, biz);
create index if not exists idx_idea_user_biz on idea(user_id, biz);
create index if not exists idx_media_user_biz on media(user_id, biz);

do $$
begin
  if not exists (
    select 1 from pg_constraint where conname = 'post_user_biz_fkey'
  ) then
    alter table post
      add constraint post_user_biz_fkey
      foreign key (user_id, biz)
      references business(user_id, slug)
      on update cascade
      on delete cascade;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'idea_user_biz_fkey'
  ) then
    alter table idea
      add constraint idea_user_biz_fkey
      foreign key (user_id, biz)
      references business(user_id, slug)
      on update cascade
      on delete cascade;
  end if;

  if not exists (
    select 1 from pg_constraint where conname = 'media_user_biz_fkey'
  ) then
    alter table media
      add constraint media_user_biz_fkey
      foreign key (user_id, biz)
      references business(user_id, slug)
      on update cascade
      on delete cascade;
  end if;
end $$;

-- ---------------------------------------------------------------------------
-- 3) Security hardening
-- ---------------------------------------------------------------------------
create or replace function set_updated_at()
returns trigger
language plpgsql
set search_path = public
as $$
begin
  new.updated_at = now();
  return new;
end;
$$;

-- AI usage: service-role only; callers must pass the user id explicitly.
create or replace function increment_ai_usage(p_user_id uuid, p_cost numeric)
returns table(spent_usd numeric, request_count integer)
language plpgsql
security definer
set search_path = public
as $$
begin
  if p_user_id is null then
    raise exception 'user id required';
  end if;

  return query
  insert into ai_usage_daily (user_id, usage_date, spent_usd, request_count)
  values (p_user_id, (now() at time zone 'utc')::date, greatest(p_cost, 0), 1)
  on conflict (user_id, usage_date)
  do update set
    spent_usd = ai_usage_daily.spent_usd + greatest(excluded.spent_usd, 0),
    request_count = ai_usage_daily.request_count + 1,
    updated_at = now()
  returning ai_usage_daily.spent_usd, ai_usage_daily.request_count;
end;
$$;

-- Drop old single-arg overload if present.
drop function if exists increment_ai_usage(numeric);

revoke all on function increment_ai_usage(uuid, numeric) from public;
revoke all on function increment_ai_usage(uuid, numeric) from anon;
revoke all on function increment_ai_usage(uuid, numeric) from authenticated;
grant execute on function increment_ai_usage(uuid, numeric) to service_role;

-- Optimize RLS initplans: wrap auth.uid() in a subquery.
drop policy if exists "business_select_own" on business;
create policy "business_select_own" on business
  for select using (user_id = (select auth.uid()));
drop policy if exists "business_insert_own" on business;
create policy "business_insert_own" on business
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "business_update_own" on business;
create policy "business_update_own" on business
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "business_delete_own" on business;
create policy "business_delete_own" on business
  for delete using (user_id = (select auth.uid()));

drop policy if exists "post_select_own" on post;
create policy "post_select_own" on post
  for select using (user_id = (select auth.uid()));
drop policy if exists "post_insert_own" on post;
create policy "post_insert_own" on post
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "post_update_own" on post;
create policy "post_update_own" on post
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "post_delete_own" on post;
create policy "post_delete_own" on post
  for delete using (user_id = (select auth.uid()));

drop policy if exists "idea_select_own" on idea;
create policy "idea_select_own" on idea
  for select using (user_id = (select auth.uid()));
drop policy if exists "idea_insert_own" on idea;
create policy "idea_insert_own" on idea
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "idea_update_own" on idea;
create policy "idea_update_own" on idea
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "idea_delete_own" on idea;
create policy "idea_delete_own" on idea
  for delete using (user_id = (select auth.uid()));

drop policy if exists "media_select_own" on media;
create policy "media_select_own" on media
  for select using (user_id = (select auth.uid()));
drop policy if exists "media_insert_own" on media;
create policy "media_insert_own" on media
  for insert with check (user_id = (select auth.uid()));
drop policy if exists "media_update_own" on media;
create policy "media_update_own" on media
  for update using (user_id = (select auth.uid())) with check (user_id = (select auth.uid()));
drop policy if exists "media_delete_own" on media;
create policy "media_delete_own" on media
  for delete using (user_id = (select auth.uid()));

drop policy if exists "ai_usage_select_own" on ai_usage_daily;
create policy "ai_usage_select_own" on ai_usage_daily
  for select using (user_id = (select auth.uid()));

-- Remove broad public listing on the media bucket. Direct public object URLs
-- still work for a public bucket without allowing clients to list all objects.
drop policy if exists "media_objects_read" on storage.objects;
