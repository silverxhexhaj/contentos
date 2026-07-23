-- ContentOS — OAuth token refresh support for platform accounts.
-- X (Twitter) OAuth 2.0 access tokens expire after 2 hours; without the
-- refresh token persisted, every publish (manual or cron) more than 2h after
-- connecting fails with 401. Store the encrypted refresh token and the
-- absolute expiry so the publish path can refresh just-in-time.
-- Applies via Supabase SQL editor or `supabase db push`. Idempotent.

alter table platform_account add column if not exists refresh_token_enc text;
alter table platform_account add column if not exists token_expires_at timestamptz;
