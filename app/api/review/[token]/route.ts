import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/db/supabase';
import { getBusinessByShareToken } from '@/lib/db/queries';

/**
 * Public client-review decision endpoint (no auth — the unguessable share
 * token in the URL is the credential). The client taps Approve or Request
 * changes on /review/<token>; this updates the post's status.
 *
 * Uses the service-role client (RLS bypassed), so every update is explicitly
 * scoped to the token's business owner + slug and to posts currently in the
 * review cycle.
 */

interface DecisionBody {
  postId: string;
  action: 'approve' | 'changes';
  feedback?: string;
}

export async function POST(
  req: Request,
  ctx: { params: Promise<{ token: string }> }
) {
  try {
    const { token } = await ctx.params;
    if (!token || token.length < 16) {
      return NextResponse.json({ error: 'Invalid link' }, { status: 404 });
    }

    const body = (await req.json()) as DecisionBody;
    if (!body?.postId || (body.action !== 'approve' && body.action !== 'changes')) {
      return NextResponse.json({ error: 'Invalid request' }, { status: 400 });
    }

    const svc = createServiceClient();
    const business = await getBusinessByShareToken(svc, token);
    if (!business) {
      return NextResponse.json({ error: 'Invalid link' }, { status: 404 });
    }

    const patch =
      body.action === 'approve'
        ? { status: 'approved', feedback: null }
        : { status: 'draft', feedback: (body.feedback ?? '').slice(0, 2000) || null };

    const { data, error } = await svc
      .from('post')
      .update(patch)
      .eq('id', body.postId)
      .eq('user_id', business.userId)
      .eq('biz', business.slug)
      .in('status', ['approval', 'approved'])
      .select('id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    return NextResponse.json({ ok: true, status: patch.status });
  } catch {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
