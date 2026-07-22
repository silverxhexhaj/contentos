// Stripe helpers for ContentOS billing.
//
// No `stripe` npm dependency — the Checkout Session is created via the Stripe
// REST API with `fetch`, and webhook signatures are verified with `node:crypto`
// (constant-time HMAC-SHA256, matching Stripe's documented scheme). Everything
// degrades gracefully when the Stripe env vars are absent (`hasStripe()` gate).
//
// Never logs secrets or full payloads.

import { createHmac, timingSafeEqual } from 'node:crypto';

/** True only when both the secret key and the target price id are configured. */
export function hasStripe(): boolean {
  return Boolean(process.env.STRIPE_SECRET_KEY && process.env.STRIPE_PRICE_ID);
}

function appUrl(): string {
  return process.env.APP_URL || 'http://localhost:3000';
}

/**
 * Form-encoded params for `POST /v1/checkout/sessions`.
 * Pure — reads only STRIPE_PRICE_ID + APP_URL from the env, never the body.
 */
export function buildCheckoutParams(args: { userId: string; email?: string }): URLSearchParams {
  const base = appUrl().replace(/\/$/, '');
  const params = new URLSearchParams();
  params.set('mode', 'subscription');
  params.set('line_items[0][price]', process.env.STRIPE_PRICE_ID ?? '');
  params.set('line_items[0][quantity]', '1');
  params.set('client_reference_id', args.userId);
  params.set('success_url', `${base}/billing?checkout=success`);
  params.set('cancel_url', `${base}/billing?checkout=cancelled`);
  if (args.email) {
    params.set('customer_email', args.email);
  }
  return params;
}

/**
 * Create a Stripe Checkout Session via REST. Returns the hosted checkout URL,
 * or a typed error: `unavailable` when Stripe isn't configured, `failed` on any
 * network / non-2xx / malformed response. Never throws.
 */
export async function createCheckoutSession(args: {
  userId: string;
  email?: string;
}): Promise<{ url: string } | { error: 'unavailable' | 'failed' }> {
  if (!hasStripe()) return { error: 'unavailable' };

  try {
    const res = await fetch('https://api.stripe.com/v1/checkout/sessions', {
      method: 'POST',
      headers: {
        Authorization: `Bearer ${process.env.STRIPE_SECRET_KEY}`,
        'Content-Type': 'application/x-www-form-urlencoded',
      },
      body: buildCheckoutParams(args).toString(),
    });

    if (!res.ok) return { error: 'failed' };

    const data = (await res.json()) as { url?: string };
    if (!data.url) return { error: 'failed' };
    return { url: data.url };
  } catch {
    return { error: 'failed' };
  }
}

/**
 * Verify a Stripe webhook signature.
 *
 * Stripe's `Stripe-Signature` header is `t=<timestamp>,v1=<hex-hmac>,...`. The
 * expected signature is `HMAC-SHA256(secret, "<t>.<payload>")` as hex. Compared
 * in constant time via `timingSafeEqual` with an explicit length guard.
 * Returns false on any malformed header rather than throwing.
 */
export function verifyStripeSignature(
  payload: string,
  sigHeader: string,
  secret: string
): boolean {
  if (!payload || !sigHeader || !secret) return false;

  let timestamp: string | undefined;
  let v1: string | undefined;
  for (const part of sigHeader.split(',')) {
    const eq = part.indexOf('=');
    if (eq === -1) continue;
    const key = part.slice(0, eq).trim();
    const value = part.slice(eq + 1).trim();
    if (key === 't') timestamp = value;
    else if (key === 'v1') v1 = value;
  }

  if (!timestamp || !v1) return false;

  const expected = createHmac('sha256', secret)
    .update(`${timestamp}.${payload}`)
    .digest('hex');

  // Length guard: timingSafeEqual throws on unequal-length buffers.
  if (v1.length !== expected.length) return false;

  try {
    return timingSafeEqual(Buffer.from(v1, 'hex'), Buffer.from(expected, 'hex'));
  } catch {
    return false;
  }
}
