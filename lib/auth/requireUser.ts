import type { SupabaseClient, User } from '@supabase/supabase-js';
import { createServerSupabase } from '@/lib/db/supabase';

/**
 * Auth guard for route handlers. `proxy.ts` already redirects unauthenticated
 * page/API requests to /login, but it fails OPEN if the Supabase env vars are
 * missing (see proxy.ts) — this is the second lock so a misconfigured deploy
 * can't let anonymous callers hit /api/ai/* and spend Anthropic credits.
 */
export async function requireUser(): Promise<{ supabase: SupabaseClient; user: User } | null> {
  const supabase = await createServerSupabase();
  const {
    data: { user },
  } = await supabase.auth.getUser();
  if (!user) return null;
  return { supabase, user };
}
