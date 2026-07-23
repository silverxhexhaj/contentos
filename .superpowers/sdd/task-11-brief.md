# Task 11 — Stripe billing + Usage page

Add subscription billing (gated behind Stripe env vars) and a "Billing & Usage" page like the
competitor's — plan status, usage tiles fed by the data the app already records (`ai_usage_daily`,
`generation_run`), and an Upgrade button. No secrets in this environment: verify the pure parts
(signature verification, gating, param building, usage formatting) by unit test + typecheck; the live
Stripe handshake is out of scope.

## Global constraints (same as all tasks)
1. **Modified Next.js** — read `node_modules/next/dist/docs/` before writing route handlers/pages
   (`AGENTS.md`). Webhook + checkout routes use `node:crypto`/service client → `runtime = 'nodejs'`.
2. `npm test` and `npm run lint` must pass; typecheck changed files. Include output in report.
3. Clean tree on branch `feature/stanley-adoption`; commit only this task's files.
4. Never log secrets or full webhook payloads. All Stripe paths degrade gracefully when unconfigured.
5. **No new npm dependency** — call Stripe via `fetch` (REST) and verify webhooks with `node:crypto`.

## Requirements

### 1. Migration `supabase/migrations/0011_billing.sql`
Idempotent, RLS + `set_updated_at` trigger mirroring `0007_content_packages.sql`:
```sql
create table if not exists subscription (
  user_id uuid primary key references auth.users(id) on delete cascade,
  plan text not null default 'free',            -- 'free' | 'pro'
  status text not null default 'inactive',      -- Stripe subscription status
  stripe_customer_id text,
  stripe_subscription_id text,
  current_period_end timestamptz,
  updated_at timestamptz not null default now()
);
```
Enable RLS; add an owner-only **select** policy (`user_id = (select auth.uid())`) — writes happen via
the service-role webhook only, so no insert/update policy for users. Add the `set_updated_at` trigger.

### 2. Stripe helpers (TDD-first for the pure parts) — `lib/billing/stripe.ts`
```ts
export function hasStripe(): boolean;   // STRIPE_SECRET_KEY && STRIPE_PRICE_ID set
export function buildCheckoutParams(args: { userId: string; email?: string }): URLSearchParams; // mode=subscription, line_items[0][price]=STRIPE_PRICE_ID, line_items[0][quantity]=1, client_reference_id=userId, success_url/cancel_url from APP_URL, customer_email if present
export async function createCheckoutSession(args: { userId: string; email?: string }):
  Promise<{ url: string } | { error: 'unavailable' | 'failed' }>;  // POST https://api.stripe.com/v1/checkout/sessions (form-encoded, Bearer STRIPE_SECRET_KEY); unavailable when !hasStripe()
export function verifyStripeSignature(payload: string, sigHeader: string, secret: string): boolean;
```
`verifyStripeSignature` implements Stripe's scheme: parse `t=<ts>,v1=<sig>` from the header, compute
`HMAC-SHA256(secret, \`${t}.${payload}\`)` hex, and **constant-time** compare against `v1` (use
`crypto.timingSafeEqual` with a length guard). Return false on any malformed header.
Test `lib/billing/stripe.test.ts`: `hasStripe` gating; `buildCheckoutParams` contains price, mode,
`client_reference_id`, and success/cancel URLs; `verifyStripeSignature` returns **true** for a
signature you compute in-test with a known secret+payload+timestamp and **false** for a tampered
sig / malformed header. (Compute the expected HMAC in the test with `node:crypto` to make a real vector.)

### 3. Usage summary (TDD-first pure formatter) — `lib/billing/usage.ts`
```ts
import type { SupabaseClient } from '@supabase/supabase-js';
export interface UsageSummary { plan: string; status: string; spendUsd30d: number; requests30d: number; generations30d: number; }
export async function getUsageSummary(supabase: SupabaseClient, userId: string): Promise<UsageSummary>;
export function formatUsd(n: number): string;      // "$1.23"
export function planLabel(plan: string): string;   // 'free' -> 'Free', 'pro' -> 'Pro'
```
`getUsageSummary`: sum `ai_usage_daily.spent_usd` + `request_count` over the last 30 days; count
`generation_run` rows in the last 30 days; read the `subscription` row for plan/status (default
`free`/`inactive` when absent). Tolerate missing tables (return zeros / defaults, like the other
queries do — the billing/rituals migrations may not be applied). Test `lib/billing/usage.test.ts` for
`formatUsd` (rounding, zero) and `planLabel`. (`getUsageSummary` itself hits Supabase — cover the pure
formatters; note the query path is integration-only.)

### 4. Routes (Node runtime, gated)
- `app/api/billing/checkout/route.ts` POST: `requireUser()` (401 if null) → `createCheckoutSession({ userId: user.id, email: user.email })`. Return `{ url }`, or `{ error: 'unavailable' }` (402/200) when Stripe isn't configured. Never take user_id from the body.
- `app/api/billing/webhook/route.ts` POST: read the **raw** request body (`await req.text()`), get the
  `stripe-signature` header. If `!STRIPE_WEBHOOK_SECRET` → 503 `unavailable`. Verify with
  `verifyStripeSignature`; on failure → 400. On success, parse the event and handle
  `checkout.session.completed` and `customer.subscription.updated` / `customer.subscription.deleted`:
  upsert the `subscription` row (service client) — set `plan` to `'pro'` when active, `'free'` when
  canceled/deleted; store `stripe_customer_id`, `stripe_subscription_id`, `status`, `current_period_end`.
  Map the user via `client_reference_id` (checkout) / customer id. Return `{ received: true }`. Don't log the payload.

### 5. Usage page — `app/(app)/billing/page.tsx` + nav
- Add `{ id: 'billing', label: 'Billing', href: '/billing', d: '<reasonable svg path>' }` to
  `components/shell/navItems.ts` (after `analytics`).
- Client page: fetch a small `GET /api/billing/usage` (add this route: `requireUser` → `getUsageSummary`)
  and render, like the competitor's "Billing & Usage": plan/status header, tiles for spend (30d),
  requests (30d), generations (30d), and an **Upgrade** button that POSTs `/api/billing/checkout` and
  `window.location = url` on success — or shows "Billing isn't configured yet" when the response is
  `unavailable`. Reuse `Card`/`Eyebrow` and CSS vars; match the analytics page's visual language.

### 6. Docs — append to `docs/cron-setup.md` (or a new `docs/billing-setup.md`)
`STRIPE_SECRET_KEY`, `STRIPE_PRICE_ID`, `STRIPE_WEBHOOK_SECRET`, `APP_URL`, the webhook endpoint path
to register in Stripe, and that billing shows `unavailable` until configured (usage tiles still work
from local data).

## Report
Write full report to `.superpowers/sdd/task-11-report.md` (signature scheme, what's gated, table,
test/lint output, explicit note the live Stripe flow is unverifiable without keys). Return only:
status, commit hash(es), one-line test summary, concerns. Commit message ends with
`Co-Authored-By: Claude Fable 5 <noreply@anthropic.com>`.
