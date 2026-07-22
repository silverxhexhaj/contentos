# Task 11 — Stripe billing + Usage page — Report

## Status: DONE

Gated Stripe subscription billing plus a Billing & Usage page. All pure logic is
unit-tested; the live Stripe handshake is out of scope (no keys in this env) and
is noted as unverifiable below.

## Files

| File | What |
| --- | --- |
| `supabase/migrations/0011_billing.sql` | `subscription` table (PK `user_id`), RLS **select-own only** (no user insert/update — writes are service-role webhook only), `set_updated_at` trigger, indexes on the Stripe ids. Idempotent; mirrors `0007`. |
| `lib/billing/stripe.ts` | `hasStripe`, `buildCheckoutParams`, `createCheckoutSession` (fetch → Stripe REST, no npm dep), `verifyStripeSignature` (constant-time HMAC-SHA256). |
| `lib/billing/stripe.test.ts` | Gating, param encoding, and a **real HMAC vector** computed in-test with `node:crypto` (true for valid, false for tampered sig / altered payload / wrong secret / malformed header / bad hex). |
| `lib/billing/usage.ts` | `UsageSummary`, `getUsageSummary` (30d spend+requests from `ai_usage_daily`, 30d count from `generation_run`, plan/status from `subscription`; missing tables → zeros/defaults), `formatUsd`, `planLabel`. |
| `lib/billing/usage.test.ts` | `formatUsd` (rounding, zero, negative/NaN → `$0.00`) and `planLabel`. |
| `app/api/billing/checkout/route.ts` | POST, `runtime='nodejs'`, `requireUser` (401), userId from session (never body), `createCheckoutSession` → `{url}` or `unavailable` (402). |
| `app/api/billing/webhook/route.ts` | POST, `runtime='nodejs'`, raw `req.text()`, `503` when no `STRIPE_WEBHOOK_SECRET`, `400` on bad signature/payload, service-client upsert for `checkout.session.completed` / `customer.subscription.updated` / `.deleted`, `{received:true}`. No payload logging. |
| `app/api/billing/usage/route.ts` | GET, `runtime='nodejs'`, `requireUser` → `getUsageSummary` + `billingConfigured` flag; degrades to zeros on error. |
| `app/(app)/billing/page.tsx` | Client page: plan/status header, spend/requests/generations tiles, Upgrade button → POST checkout → `window.location`, "Billing isn't configured yet" when unavailable. Reuses `Card`/`Eyebrow`/`Button`, matches analytics visual language. |
| `components/shell/navItems.ts` | Added `billing` nav item after `analytics`. |
| `docs/billing-setup.md` | Env vars, gating, webhook endpoint + events to register, DB/RLS notes. |

## Webhook signature scheme

`verifyStripeSignature(payload, sigHeader, secret)` implements Stripe's scheme:
parse `t=<ts>,v1=<sig>` from the header, compute
`HMAC-SHA256(secret, "<t>.<payload>")` as hex, and compare against `v1` in
constant time via `crypto.timingSafeEqual` with a length guard (avoids the
throw on unequal-length buffers). Returns `false` on any malformed header
(missing `t`/`v1`, empty, non-hex) instead of throwing. The webhook route reads
the **raw** body before parsing so the signed bytes are verified exactly.

## What's gated

- `hasStripe()` = `STRIPE_SECRET_KEY && STRIPE_PRICE_ID`. Unset → checkout
  returns `{error:'unavailable'}` (402); the page shows "Billing isn't
  configured yet". Usage tiles still render from local data.
- `STRIPE_WEBHOOK_SECRET` unset → webhook returns `503 unavailable`.
- All three tables (`ai_usage_daily`, `generation_run`, `subscription`) tolerate
  being unmigrated: reads return zeros/defaults; the webhook acknowledges
  receipt without persisting.

## Verification

- `npm test` → **19 files, 164 tests passed** (24 in the two new billing specs).
- `npm run lint` → **0 errors**, 12 warnings (all pre-existing, unrelated files).
- `npx tsc --noEmit` → clean.

## Concerns / notes

- **Live Stripe flow is unverifiable without keys** — the real Checkout
  round-trip and webhook delivery (`createCheckoutSession` fetch, event
  parsing/upsert against a live Stripe payload) can only be exercised with real
  `STRIPE_*` secrets and a registered endpoint. The pure signature/param/format
  logic is fully unit-tested; the DB query path is integration-only.
- `formatUsd` uses `toFixed(2)`; the classic `1.005` float-representation edge
  was intentionally avoided in tests (JS represents it below the boundary). Not
  a defect for display-of-recorded-spend.
- Subscription events (`customer.subscription.updated/deleted`) map to the user
  by `stripe_customer_id`, which is established on `checkout.session.completed`
  (via `client_reference_id`). An out-of-order/unknown-customer event is a no-op.

---

## Review fixes (feature/stanley-adoption, on top of 5c0f034)

### Status: DONE

### 1. IMPORTANT — webhook no longer swallows real DB errors as 200

`app/api/billing/webhook/route.ts`: the `subscription` upsert/update calls now
capture `{ error }` explicitly (supabase-js resolves errors rather than
throwing) and `throw` when present. The single catch block at the bottom
distinguishes the two cases via the shared `isMissingTableError` helper
(now exported from `lib/billing/usage.ts` instead of duplicated):

- Missing table (`42P01` / `PGRST205` / `PGRST204`, i.e. migration 0011 not
  applied) → still acknowledge with `200 {received:true}` so Stripe doesn't
  hammer retries for a table that simply doesn't exist yet.
- Any other error (transient DB failure, network blip, etc.) → `500
  {error:'processing failed'}` so Stripe retries the event instead of a
  paying customer silently staying on `free`. Payload is still never logged.

### 2. MINOR (security) — multiple `v1` signatures honored during rotation

`lib/billing/stripe.ts` `verifyStripeSignature`: the header parser now
collects ALL `v1=` values into an array instead of overwriting a single
variable. Each candidate is compared in constant time (with the same
length-guard behavior as before); the function returns `true` on the first
match. Keeps webhooks verifying correctly while two Stripe signing secrets
are active during rotation.

### 3. MINOR (security) — replay protection added

`verifyStripeSignature` gained an optional 4th parameter,
`nowSeconds: number = Math.floor(Date.now() / 1000)`. After parsing `t`, the
function now rejects (`false`) when `Math.abs(nowSeconds - t) > 300` (5-minute
tolerance) or when `t` is missing/non-numeric. Never throws. The webhook route
calls the function with only 3 args, so production behavior uses the real
current time; tests pass `nowSeconds` explicitly to stay deterministic
against the suite's fixed-timestamp HMAC vectors.

### Tests

`lib/billing/stripe.test.ts` updated:
- All existing `verifyStripeSignature` vectors now pass `nowSeconds` (pinned
  to the fixture's own `timestamp`) so the new replay check doesn't break them
  against a stale fixed timestamp.
- New: multiple-`v1` header with one correct signature → `true`; multiple-`v1`
  header with no correct signature → `false`.
- New: timestamp 301s outside tolerance → `false`; exactly at the 300s
  boundary → `true` (inclusive); malformed (non-numeric) timestamp → `false`.

### Verification

- `npx vitest run lib/billing/stripe.test.ts` → **20 passed (20)**.
- `npm test` → **19 files, 169 tests passed**.
- `npm run lint` → **0 errors**, 12 pre-existing warnings in unrelated files
  (`VisualCard.tsx`, `lib/db/queries.ts`, `studioStore.ts`) — untouched by this
  change.
- `npx tsc --noEmit` → clean.

### Concerns

- `isMissingTableError` still has a near-duplicate implementation in
  `lib/rituals/queries.ts` (pre-existing, out of scope for this task) — worth
  consolidating into one shared module at some point, but not touched here to
  keep this change minimal.
- The webhook's 500 response means Stripe will retry real failures with
  backoff; no dead-letter/alerting exists yet if a table is broken in some way
  `isMissingTableError` doesn't recognize (e.g. permissions error) — those
  correctly fall into the 500/retry path rather than being silently dropped,
  which is the intended fix, but there's still no operator-facing alert if
  retries keep failing.
