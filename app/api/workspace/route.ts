import { NextResponse } from 'next/server';
import { requireUser } from '@/lib/auth/requireUser';
import { createServiceClient } from '@/lib/db/supabase';
import {
  ensurePersonalWorkspace,
  listWorkspaceMembers,
} from '@/lib/workspaces/queries';

/** Create or return the current user's agency workspace. */
export async function POST() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const svc = createServiceClient();
    const workspace = await ensurePersonalWorkspace(svc, auth.user.id);
    const members = await listWorkspaceMembers(svc, workspace.id);
    const me = members.find((m) => m.userId === auth.user.id);

    return NextResponse.json({
      ok: true,
      workspace,
      role: me?.role ?? 'owner',
      memberCount: members.length,
    });
  } catch (err) {
    console.error('[workspace]', err);
    return NextResponse.json(
      { error: err instanceof Error ? err.message : 'failed' },
      { status: 500 }
    );
  }
}

export async function GET() {
  const auth = await requireUser();
  if (!auth) {
    return NextResponse.json({ error: 'Not authenticated' }, { status: 401 });
  }

  try {
    const svc = createServiceClient();
    const workspace = await ensurePersonalWorkspace(svc, auth.user.id);
    const members = await listWorkspaceMembers(svc, workspace.id);
    const me = members.find((m) => m.userId === auth.user.id);
    return NextResponse.json({
      ok: true,
      workspace,
      role: me?.role ?? 'owner',
      members,
    });
  } catch (err) {
    console.error('[workspace:get]', err);
    return NextResponse.json({ error: 'failed' }, { status: 500 });
  }
}
