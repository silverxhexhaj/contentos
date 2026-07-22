# Billing & Usage (Stripe)

The **Billing** page (`/billing`) shows the signed-in user's plan plus a 30-day
usage summary. The usage tiles always work — they read data the app already
records locally (`ai_usage_daily`, `generation_run`). Paid plans and the
**Upgrade** button are **gated behind Stripe env vars**: until they're set, the
checkout endpoint reports `unavailable` and the page shows a "Billing isn't
configured yet" note, but usage still renders.

No new npm dependency is used — the Stripe Checkout Session is created with a
plain `fetch` to the Stripe REST API (`lib/billing/stripe.ts`), and webhook
signatures are verified with `node:crypto` (constant-time HMAC-SHA256, Stripe's
documented `t=<ts>,v1=<sig>` scheme). Secrets and webhook payloads are never
logged.

## Environment variables

| Var | Purpose |
| --- | --- |
| `STRIPE_SECRET_KEY` | Stripe secret key (`sk_live_…` / `sk_test_…`). Used server-side as the Bearer token for the Checkout Session REST call. |
| `STRIPE_PRICE_ID` | The recurring Price to subscribe the user to (`price_…`). |
| `STRIPE_WEBHOOK_SECRET` | Signing secret for the webhook endpoint (`whsec_…`). Required to accept webhook events. |
| `APP_URL` | Public base URL (e.g. `https://app.example.com`) — used to build the checkout `success_url` / `cancel_url`. Defaults to `http://localhost:3000`. |

Gating rules:

- **`STRIPE_SECRET_KEY` + `STRIPE_PRICE_ID` unset** → `hasStripe()` is `false`.
  `POST /api/billing/checkout` returns `{ "error": "unavailable" }` (`402`) and
  the Upgrade button shows "Billing isn't configured yet". The rest of the page
  (usage tiles, plan header) still works from local data.
- **`STRIPE_WEBHOOK_SECRET` unset** → `POST /api/billing/webhook` returns
  `{ "error": "unavailable" }` (`503`). No subscription state can change until
  it's set.
- **All set** → checkout + webhook are live.

## Webhook endpoint

Register this endpoint in the Stripe Dashboard (Developers → Webhooks):

```
POST https://<APP_URL>/api/billing/webhook
```

Subscribe it to at least these events:

- `checkout.session.completed` — sets the user's plan to **pro** and stores the
  Stripe customer / subscription ids. The user is mapped via the
  `client_reference_id` set on the Checkout Session (the user's id).
- `customer.subscription.updated` — mirrors the subscription `status` and
  `current_period_end`; keeps plan **pro** while active/trialing/past_due,
  otherwise **free**. Mapped by `stripe_customer_id`.
- `customer.subscription.deleted` — sets the plan back to **free** /
  `canceled`. Mapped by `stripe_customer_id`.

The endpoint verifies every request's `Stripe-Signature` header before doing
anything; a missing/tampered signature returns `400`. Handled events return
`{ "received": true }`.

Copy the endpoint's **Signing secret** into `STRIPE_WEBHOOK_SECRET`.

## Database

Subscription state lives in the `subscription` table (migration
`0011_billing.sql`): one row per user with `plan`, `status`, the Stripe ids, and
`current_period_end`. RLS lets a user **read only their own row**; there is no
insert/update policy for users — writes happen exclusively through the
service-role webhook, so nobody can self-upgrade by writing the table with their
own session. Apply it with `supabase db push` (or paste into the SQL editor).
Until it's applied, the webhook acknowledges receipt without persisting and the
usage summary falls back to `free` / `inactive`.
