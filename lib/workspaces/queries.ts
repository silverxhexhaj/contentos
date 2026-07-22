import type { SupabaseClient } from '@supabase/supabase-js';

export type WorkspaceRole = 'owner' | 'editor' | 'viewer';

export interface Workspace {
  id: string;
  name: string;
  ownerId: string;
  createdAt: string;
  updatedAt: string;
}

export interface WorkspaceMember {
  workspaceId: string;
  userId: string;
  role: WorkspaceRole;
  createdAt: string;
}

/** Ensure the user has a personal workspace; return it. */
export async function ensurePersonalWorkspace(
  client: SupabaseClient,
  userId: string,
  name = 'Agency workspace'
): Promise<Workspace> {
  const { data: existing } = await client
    .from('workspace')
    .select('*')
    .eq('owner_id', userId)
    .order('created_at', { ascending: true })
    .limit(1)
    .maybeSingle();

  if (existing) {
    return {
      id: existing.id,
      name: existing.name,
      ownerId: existing.owner_id,
      createdAt: existing.created_at,
      updatedAt: existing.updated_at,
    };
  }

  const { data, error } = await client
    .from('workspace')
    .insert({ name, owner_id: userId })
    .select('*')
    .single();
  if (error) throw error;

  await client.from('workspace_member').upsert({
    workspace_id: data.id,
    user_id: userId,
    role: 'owner',
  });

  return {
    id: data.id,
    name: data.name,
    ownerId: data.owner_id,
    createdAt: data.created_at,
    updatedAt: data.updated_at,
  };
}

export async function listWorkspaceMembers(
  client: SupabaseClient,
  workspaceId: string
): Promise<WorkspaceMember[]> {
  const { data, error } = await client
    .from('workspace_member')
    .select('*')
    .eq('workspace_id', workspaceId);
  if (error) throw error;
  return (data ?? []).map((row) => ({
    workspaceId: row.workspace_id,
    userId: row.user_id,
    role: row.role as WorkspaceRole,
    createdAt: row.created_at,
  }));
}

export async function addWorkspaceMember(
  client: SupabaseClient,
  workspaceId: string,
  userId: string,
  role: WorkspaceRole = 'editor'
): Promise<void> {
  const { error } = await client.from('workspace_member').upsert({
    workspace_id: workspaceId,
    user_id: userId,
    role,
  });
  if (error) throw error;
}

export async function attachBusinessToWorkspace(
  client: SupabaseClient,
  userId: string,
  bizSlug: string,
  workspaceId: string
): Promise<void> {
  const { error } = await client
    .from('business')
    .update({ workspace_id: workspaceId })
    .eq('user_id', userId)
    .eq('slug', bizSlug);
  if (error) throw error;
}
