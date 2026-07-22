import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { runEnabledRituals } from '@/lib/rituals/run';

interface RunBody {
  type?: string;
  biz?: string;
}

/** POST → run enabled rituals (or a single requested type) → { runs }. */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: RunBody = {};
  try {
    body = (await req.json()) as RunBody;
  } catch {
    /* empty body is fine — runs all enabled rituals */
  }

  try {
    const runs = await runEnabledRituals(supabase, user.id, {
      type: body.type,
      biz: body.biz,
      userEmail: user.email ?? undefined,
    });
    return NextResponse.json({ runs });
  } catch {
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
