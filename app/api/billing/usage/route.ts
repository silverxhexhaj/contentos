import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { getUsageSummary } from '@/lib/billing/usage';
import { hasStripe } from '@/lib/billing/stripe';

// getUsageSummary reads Supabase server-side; keep on the Node runtime.
export const runtime = 'nodejs';

/** GET → 30-day usage summary + plan/status for the Billing & Usage page. */
export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  try {
    const summary = await getUsageSummary(supabase, user.id);
    return NextResponse.json({ ...summary, billingConfigured: hasStripe() });
  } catch {
    // Degrade to zeros rather than 500 — the page should always render.
    return NextResponse.json({
      plan: 'free',
      status: 'inactive',
      spendUsd30d: 0,
      requests30d: 0,
      generations30d: 0,
      billingConfigured: hasStripe(),
    });
  }
}
