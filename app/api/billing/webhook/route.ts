import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/db/supabase';
import { verifyStripeSignature } from '@/lib/billing/stripe';
import { isMissingTableError } from '@/lib/billing/usage';

// node:crypto (signature verify) + service-role client — Node runtime only.
export const runtime = 'nodejs';

/** Stripe subscription statuses that count as an active paid ("pro") plan. */
const ACTIVE_STATUSES = new Set(['active', 'trialing', 'past_due']);

interface StripeCheckoutSession {
  client_reference_id?: string | null;
  customer?: string | null;
  subscription?: string | null;
  status?: string | null;
}

interface StripeSubscription {
  id?: string | null;
  customer?: string | null;
  status?: string | null;
  current_period_end?: number | null;
}

interface StripeEvent {
  type?: string;
  data?: { object?: StripeCheckoutSession & StripeSubscription };
}

/** Convert a Stripe unix timestamp (seconds) to an ISO string, or null. */
function toIso(unixSeconds: number | null | undefined): string | null {
  if (typeof unixSeconds !== 'number' || !Number.isFinite(unixSeconds)) return null;
  return new Date(unixSeconds * 1000).toISOString();
}

/**
 * POST → Stripe webhook receiver.
 *
 * Reads the raw body (required for signature verification), rejects unsigned /
 * tampered requests, then mirrors subscription state into the `subscription`
 * table via the service-role client (which bypasses the table's read-only RLS).
 * Never logs the payload.
 */
export async function POST(req: Request) {
  const secret = process.env.STRIPE_WEBHOOK_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }

  const payload = await req.text();
  const sigHeader = req.headers.get('stripe-signature') ?? '';

  if (!verifyStripeSignature(payload, sigHeader, secret)) {
    return NextResponse.json({ error: 'invalid signature' }, { status: 400 });
  }

  let event: StripeEvent;
  try {
    event = JSON.parse(payload) as StripeEvent;
  } catch {
    return NextResponse.json({ error: 'invalid payload' }, { status: 400 });
  }

  const object = event.data?.object;
  if (!object) {
    return NextResponse.json({ received: true });
  }

  const supabase = createServiceClient();

  try {
    switch (event.type) {
      case 'checkout.session.completed': {
        const userId = object.client_reference_id;
        if (userId) {
          const { error } = await supabase.from('subscription').upsert(
            {
              user_id: userId,
              plan: 'pro',
              status: 'active',
              stripe_customer_id: object.customer ?? null,
              stripe_subscription_id: object.subscription ?? null,
              updated_at: new Date().toISOString(),
            },
            { onConflict: 'user_id' }
          );
          if (error && !isMissingTableError(error)) throw error;
        }
        break;
      }

      case 'customer.subscription.updated':
      case 'customer.subscription.deleted': {
        // These events don't carry client_reference_id — map by customer id.
        const customerId = object.customer;
        if (customerId) {
          const status = object.status ?? '';
          const isDeleted = event.type === 'customer.subscription.deleted';
          const plan = !isDeleted && ACTIVE_STATUSES.has(status) ? 'pro' : 'free';
          const { error } = await supabase
            .from('subscription')
            .update({
              plan,
              status: isDeleted ? 'canceled' : status || 'inactive',
              stripe_subscription_id: object.id ?? null,
              current_period_end: toIso(object.current_period_end),
              updated_at: new Date().toISOString(),
            })
            .eq('stripe_customer_id', customerId);
          if (error && !isMissingTableError(error)) throw error;
        }
        break;
      }

      default:
        // Unhandled event types are acknowledged so Stripe stops retrying.
        break;
    }
  } catch (error) {
    if (isMissingTableError(error as { code?: string } | null)) {
      // Migration 0011 not applied yet — acknowledge receipt so Stripe doesn't
      // hammer retries for a table that simply doesn't exist. Nothing sensitive
      // is logged.
      return NextResponse.json({ received: true });
    }
    // Any other failure (transient DB error, network blip, etc.) — return 500
    // so Stripe retries the event instead of a paying customer silently
    // staying on `free`. Never log the payload.
    return NextResponse.json({ error: 'processing failed' }, { status: 500 });
  }

  return NextResponse.json({ received: true });
}
