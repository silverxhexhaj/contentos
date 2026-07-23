import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { createServiceClient } from '@/lib/db/supabase';
import { publishToPlatform, type PublishJobResult } from '@/lib/publish/execute';

// node:crypto (via decryptToken) — keep off the edge runtime.
export const runtime = 'nodejs';

/**
 * Publish adapter entrypoint.
 * - LinkedIn with connected platform_account → live UGC publish + durable job.
 * - Other platforms / missing credentials → export-only handoff mode.
 */

interface PublishBody {
  businessId: string;
  platforms: string[];
  packageId?: string | null;
  postId?: string | null;
  caption?: string;
  hashtags?: string[];
  imageUrl?: string;
  hook?: string;
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { user } = auth;

  try {
    const body = (await req.json()) as PublishBody;
    if (!body.businessId || !body.platforms?.length) {
      return NextResponse.json({ error: 'failed' }, { status: 400 });
    }

    const svc = createServiceClient();
    const jobs: PublishJobResult[] = [];
    let liveCount = 0;

    for (const platform of body.platforms) {
      const result = await publishToPlatform(svc, {
        userId: user.id,
        businessId: body.businessId,
        platform,
        postId: body.postId ?? '',
        caption: body.caption,
        hashtags: body.hashtags,
        imageUrl: body.imageUrl,
        hook: body.hook,
        packageId: body.packageId,
      });

      jobs.push(result);
      // 'published' (live LinkedIn adapter) and 'queued' (job accepted for a
      // future adapter) both count as a live publish outcome — mirrors the
      // pre-refactor loop, which incremented liveCount in both cases.
      if (result.status === 'published' || result.status === 'queued') {
        liveCount += 1;
      }
    }

    if (liveCount === 0) {
      // A failed job means a connected account DID attempt to publish — saying
      // "no live platform connections" would hide the real error (e.g. an
      // expired token). Surface the first failure instead.
      const firstFailure = jobs.find((j) => j.status === 'failed');
      if (firstFailure) {
        return NextResponse.json({
          ok: true,
          mode: 'live',
          jobs,
          message: `Publish to ${firstFailure.platform} failed — ${
            firstFailure.error ?? 'unknown error'
          }`,
        });
      }
      return NextResponse.json({
        ok: true,
        mode: 'export',
        jobs,
        message:
          'No live platform connections yet. Package marked ready — use Export package to hand off captions + images.',
      });
    }

    const publishedJobs = jobs.filter((j) => j.status === 'published');
    const failedJobs = jobs.filter((j) => j.status === 'failed');
    const PLATFORM_LABEL: Record<string, string> = { li: 'LinkedIn', x: 'X' };
    const label = (p: string) => PLATFORM_LABEL[p] ?? p;

    let message =
      publishedJobs.length > 0
        ? `Published to ${publishedJobs.map((j) => label(j.platform)).join(', ')}`
        : `Queued ${liveCount} publish job${liveCount > 1 ? 's' : ''}`;
    if (failedJobs.length > 0) {
      message += ` — ${failedJobs.map((j) => label(j.platform)).join(', ')} failed: ${
        failedJobs[0].error ?? 'unknown error'
      }`;
    }

    return NextResponse.json({
      ok: true,
      mode: 'live',
      jobs,
      message,
    });
  } catch (err) {
    console.error('[publish]', err);
    return NextResponse.json({
      ok: true,
      mode: 'export',
      jobs: [],
      message: 'Publishing adapter unavailable — use Export package for handoff.',
    });
  }
}
