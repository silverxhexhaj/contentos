import { NextResponse } from 'next/server';
import { createServiceClient } from '@/lib/db/supabase';
import { publishToPlatform } from '@/lib/publish/execute';
import { duePosts } from '@/lib/publish/schedule';
import type { SeedPost } from '@/lib/seed/types';

// node:crypto (via decryptToken, inside publishToPlatform) — keep off the edge runtime.
export const runtime = 'nodejs';

/**
 * Cron-only publish worker — NOT a user-facing route.
 *
 * Drains due `status = 'scheduled'` posts through the same `publishToPlatform`
 * helper the manual `/api/publish` route uses, so scheduling a post actually
 * results in a publish attempt once its day+time arrives.
 *
 * Auth is a shared secret (`CRON_SECRET`), not a user session — Vercel Cron
 * sends it automatically as `Authorization: Bearer <CRON_SECRET>` when the env
 * var is configured on the project. See docs/cron-setup.md.
 */

// Bound a single run so one invocation can't run indefinitely.
const BATCH_CAP = 50;

interface DuePostRow
  extends Pick<SeedPost, 'day' | 'time' | 'status' | 'id' | 'biz' | 'caption' | 'hashtags'> {
  user_id: string;
  pl: string | null;
  cta: string | null;
  image_url: string | null;
}

function isAuthorized(req: Request, secret: string): boolean {
  const header = req.headers.get('authorization') ?? '';
  return header === `Bearer ${secret}`;
}

async function handle(req: Request): Promise<NextResponse> {
  const secret = process.env.CRON_SECRET;
  if (!secret) {
    return NextResponse.json({ error: 'unavailable' }, { status: 503 });
  }
  if (!isAuthorized(req, secret)) {
    return NextResponse.json({ error: 'unauthorized' }, { status: 401 });
  }

  const svc = createServiceClient();

  const { data: rows, error: queryError } = await svc
    .from('post')
    .select('id, user_id, biz, pl, day, time, status, caption, hashtags, cta, image_url')
    .eq('status', 'scheduled');

  if (queryError) {
    console.error('[cron/publish] failed to load scheduled posts', queryError.message);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }

  const due = duePosts((rows ?? []) as DuePostRow[], new Date()).slice(0, BATCH_CAP);

  let published = 0;
  let failed = 0;
  let skipped = 0;

  for (const post of due) {
    try {
      if (!post.pl) {
        skipped += 1;
        continue;
      }

      const { data: account } = await svc
        .from('platform_account')
        .select('id')
        .eq('user_id', post.user_id)
        .eq('biz', post.biz)
        .eq('platform', post.pl)
        .maybeSingle();

      if (!account) {
        // No connected account — leave scheduled for manual handoff, don't fail-loop.
        skipped += 1;
        continue;
      }

      const result = await publishToPlatform(svc, {
        userId: post.user_id,
        businessId: post.biz,
        platform: post.pl,
        postId: post.id,
        caption: post.caption ?? undefined,
        hashtags: post.hashtags ?? undefined,
        imageUrl: post.image_url ?? undefined,
      });

      // 'published' (live LinkedIn adapter) and 'queued' (job accepted for a
      // future adapter) both count as a successful publish outcome — same
      // convention the manual /api/publish route uses for its liveCount.
      const ok = result.status === 'published' || result.status === 'queued';

      await svc
        .from('post')
        .update({ status: ok ? 'published' : 'failed' })
        .eq('id', post.id);

      if (ok) {
        published += 1;
      } else {
        failed += 1;
      }
    } catch (err) {
      failed += 1;
      console.error('[cron/publish] post threw', post.id, err);
      try {
        await svc.from('post').update({ status: 'failed' }).eq('id', post.id);
      } catch {
        /* best-effort — don't let a status-update failure abort the batch */
      }
    }
  }

  const summary = { ok: true, processed: due.length, published, failed, skipped };
  console.log(
    `[cron/publish] processed=${summary.processed} published=${published} failed=${failed} skipped=${skipped}`
  );
  return NextResponse.json(summary);
}

// Vercel Cron sends GET; keep POST too for manual/curl triggering.
export async function GET(req: Request) {
  return handle(req);
}

export async function POST(req: Request) {
  return handle(req);
}
