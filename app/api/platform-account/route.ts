import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { createServiceClient } from '@/lib/db/supabase';

/**
 * Connect a platform account for live publishing.
 * LinkedIn is the first production adapter — stores access token + author URN in meta.
 */
interface ConnectBody {
  businessId: string;
  platform: string;
  handle?: string;
  accessToken: string;
  /** LinkedIn person/org URN, e.g. urn:li:person:xxx */
  authorUrn?: string;
}

export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const body = (await req.json()) as ConnectBody;
    if (!body.businessId || !body.platform || !body.accessToken?.trim()) {
      return NextResponse.json({ error: 'Missing fields' }, { status: 400 });
    }

    const platform = body.platform.toLowerCase();
    if (platform === 'li' && !body.authorUrn?.startsWith('urn:li:')) {
      return NextResponse.json(
        { error: 'LinkedIn requires authorUrn (urn:li:person:… or urn:li:organization:…)' },
        { status: 400 }
      );
    }

    const svc = createServiceClient();
    const { data, error } = await svc
      .from('platform_account')
      .upsert(
        {
          user_id: auth.user.id,
          biz: body.businessId,
          platform,
          handle: body.handle || null,
          access_token_enc: body.accessToken.trim(),
          meta: {
            authorUrn: body.authorUrn || null,
            connectedAt: new Date().toISOString(),
          },
        },
        { onConflict: 'user_id,biz,platform' }
      )
      .select('id, platform, handle')
      .single();

    if (error) {
      return NextResponse.json({ error: error.message }, { status: 500 });
    }

    return NextResponse.json({ ok: true, account: data });
  } catch (err) {
    console.error('[platform-account]', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}

export async function GET(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  const biz = new URL(req.url).searchParams.get('businessId');
  if (!biz) {
    return NextResponse.json({ error: 'businessId required' }, { status: 400 });
  }

  const svc = createServiceClient();
  const { data, error } = await svc
    .from('platform_account')
    .select('id, platform, handle, meta, created_at')
    .eq('user_id', auth.user.id)
    .eq('biz', biz);

  if (error) {
    return NextResponse.json({ error: error.message }, { status: 500 });
  }

  return NextResponse.json({
    accounts: (data ?? []).map((a) => ({
      id: a.id,
      platform: a.platform,
      handle: a.handle,
      connected: true,
      hasToken: true,
    })),
  });
}
