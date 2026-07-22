import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { createCheckoutSession } from '@/lib/billing/stripe';

// Uses STRIPE_SECRET_KEY via fetch to Stripe REST — keep off the edge runtime.
export const runtime = 'nodejs';

/**
 * POST → start a Stripe Checkout Session for the authenticated user.
 * The user id is taken from the session (never the request body) so nobody can
 * check out on another account. Returns `{ url }` on success, or
 * `{ error: 'unavailable' }` (402) when Stripe isn't configured.
 */
export async function POST() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { user } = auth;

  const result = await createCheckoutSession({
    userId: user.id,
    email: user.email,
  });

  if ('url' in result) {
    return NextResponse.json({ url: result.url });
  }

  if (result.error === 'unavailable') {
    return NextResponse.json({ error: 'unavailable' }, { status: 402 });
  }
  return NextResponse.json({ error: 'failed' }, { status: 502 });
}
