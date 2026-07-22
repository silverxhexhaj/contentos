import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { RITUAL_DEFINITIONS } from '@/lib/rituals/registry';
import {
  listRituals,
  listRitualRuns,
  upsertRitual,
  MissingRitualTableError,
} from '@/lib/rituals/queries';

/** GET → definitions + the user's saved ritual configs + recent runs. */
export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  const [rituals, runs] = await Promise.all([
    listRituals(supabase, user.id),
    listRitualRuns(supabase, user.id),
  ]);

  return NextResponse.json({ definitions: RITUAL_DEFINITIONS, rituals, runs });
}

interface UpsertBody {
  type?: string;
  biz?: string;
  enabled?: boolean;
  config?: Record<string, unknown>;
}

/** POST → upsert a ritual config { type, biz?, enabled, config? }. */
export async function POST(req: Request) {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }
  const { supabase, user } = auth;

  let body: UpsertBody;
  try {
    body = (await req.json()) as UpsertBody;
  } catch {
    return NextResponse.json({ error: 'Invalid body' }, { status: 400 });
  }

  if (!body.type) {
    return NextResponse.json({ error: 'Missing type' }, { status: 400 });
  }

  try {
    const ritual = await upsertRitual(supabase, user.id, {
      type: body.type,
      biz: body.biz ?? '',
      enabled: Boolean(body.enabled),
      config: body.config ?? {},
    });
    return NextResponse.json({ ritual });
  } catch (err) {
    if (err instanceof MissingRitualTableError) {
      // Migration 0010 not applied — degrade gracefully.
      return NextResponse.json({ error: 'unavailable' }, { status: 200 });
    }
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
