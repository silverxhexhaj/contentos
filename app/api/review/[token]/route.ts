import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/db/supabase';
import { getBusinessByShareToken } from '@/lib/db/queries';
import { insertReviewEvent } from '@/lib/packages/queries';

/**
 * Public client-review decision endpoint (no auth — the unguessable share
 * token in the URL is the credential). Supports per-target comments
 * (copy / image / slide / package) via review_event.
 */

interface DecisionBody {
  postId: string;
  action: 'approve' | 'changes';
  feedback?: string;
  packageId?: string;
  /** Granular targets from the review UI */
  comments?: Array<{
    targetKind: 'copy' | 'image' | 'slide' | 'package' | 'post';
    targetId?: string;
    comment: string;
  }>;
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
      .select('id, package_id')
      .maybeSingle();

    if (error) throw error;
    if (!data) {
      return NextResponse.json({ error: 'Post not found' }, { status: 404 });
    }

    const packageId =
      body.packageId ||
      (data as { package_id?: string | null }).package_id ||
      null;

    try {
      await insertReviewEvent(svc, {
        userId: business.userId,
        biz: business.slug,
        packageId,
        postId: body.postId,
        targetKind: 'post',
        targetId: body.postId,
        action: body.action,
        comment: body.feedback?.slice(0, 2000) || null,
      });

      for (const c of body.comments ?? []) {
        if (!c.comment?.trim()) continue;
        await insertReviewEvent(svc, {
          userId: business.userId,
          biz: business.slug,
          packageId,
          postId: body.postId,
          targetKind: c.targetKind,
          targetId: c.targetId ?? null,
          action: 'comment',
          comment: c.comment.slice(0, 2000),
        });
      }
    } catch (err) {
      console.warn('[review] review_event insert skipped', err);
    }

    return NextResponse.json({ ok: true, status: patch.status });
  } catch {
    return NextResponse.json({ error: 'Something went wrong' }, { status: 500 });
  }
}
