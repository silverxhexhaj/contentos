-- ContentOS — subscription billing (Stripe)
-- One row per user tracking plan/status mirrored from Stripe webhooks.
-- Writes happen ONLY via the service-role webhook (createServiceClient) —
-- users get a read-own policy but no insert/update policy, so nobody can
-- self-upgrade by writing this table with their own session.
-- Idempotent: safe to re-run. Depends on set_updated_at() (0001_init.sql).

create table if not exists subscription (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free',            -- 'free' | 'pro'
  status text not null default 'inactive',      -- Stripe subscription status
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);

create index if not exists idx_subscription_stripe_customer
  on subscription(stripe_customer_id);
create index if not exists idx_subscription_stripe_subscription
  on subscription(stripe_subscription_id);

-- ---------------------------------------------------------------------------
-- RLS: owner-only SELECT. No insert/update/delete policy — the service-role
-- webhook bypasses RLS to write; regular sessions can only read their row.
-- ---------------------------------------------------------------------------
alter table subscription enable row level security;

drop policy if exists "subscription_select_own" on subscription;
create policy "subscription_select_own" on subscription
  for select using (user_id = (select auth.uid()));

drop trigger if exists subscription_set_updated_at on subscription;
create trigger subscription_set_updated_at
before update on subscription
for each row execute function set_updated_at();
