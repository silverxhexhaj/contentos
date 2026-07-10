import { createClient, type SupabaseClient } from "@supabase/supabase-js";
import {
  createBrowserClient as createSsrBrowserClient,
  createServerClient as createSsrServerClient,
} from "@supabase/ssr";

/**
 * Supabase client factories for ContentOS, built on `@supabase/ssr`.
 *
 *  - `createBrowserClient()` — client components, uses the anon (publishable)
 *    key. Memoized so client components share one instance/session.
 *  - `createServerSupabase()` — async, server components / route handlers /
 *    server actions. Wired to Next's `cookies()` (async in Next 16) so the
 *    user's session is read from and refreshed on the request cookie jar.
 *  - `createServiceClient()` — server-only, uses the service role (secret)
 *    key and bypasses RLS. Used by seeding/admin scripts.
 */

function readEnv(name: string): string {
  const value = process.env[name];
  if (!value) {
    throw new Error(
      `Missing required environment variable "${name}". Check your .env.local (see .env.local.example).`
    );
  }
  return value;
}

let browserClient: SupabaseClient | undefined;

/** Client-side Supabase client (anon key). Safe to call from client components. */
export function createBrowserClient(): SupabaseClient {
  if (browserClient) return browserClient;

  // NOTE: reference these statically (not via readEnv's dynamic `process.env[name]`)
  // so Next.js inlines the NEXT_PUBLIC_* values into the client bundle. Dynamic
  // indexing is not statically analyzable and resolves to `undefined` in the browser.
  const url = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;

  if (!url || !anonKey) {
    throw new Error(
      "Missing NEXT_PUBLIC_SUPABASE_URL or NEXT_PUBLIC_SUPABASE_ANON_KEY. Check your .env.local (see .env.local.example)."
    );
  }

  browserClient = createSsrBrowserClient(url, anonKey);

  return browserClient;
}

/**
 * Server-side Supabase client bound to the request's cookie jar.
 * Create a fresh instance per request — do not memoize like the browser client.
 * For use in server components, route handlers, and server actions.
 */
export async function createServerSupabase(): Promise<SupabaseClient> {
  if (typeof window !== "undefined") {
    throw new Error(
      "createServerSupabase() must not be called in the browser — it reads request cookies via next/headers."
    );
  }

  // Dynamically imported so this module can still be imported from client
  // components (for `createBrowserClient`) without pulling `next/headers`
  // into the client bundle, which Next.js disallows outside Server Components.
  const { cookies } = await import("next/headers");

  const url = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const anonKey = readEnv("NEXT_PUBLIC_SUPABASE_ANON_KEY");
  const cookieStore = await cookies();

  return createSsrServerClient(url, anonKey, {
    cookies: {
      getAll() {
        return cookieStore.getAll();
      },
      setAll(cookiesToSet) {
        try {
          for (const { name, value, options } of cookiesToSet) {
            cookieStore.set(name, value, options);
          }
        } catch {
          // `set` is a no-op when called from a Server Component that isn't
          // part of a request that can mutate cookies (e.g. during
          // prerendering). Session refresh will instead happen in `proxy.ts`.
        }
      },
    },
  });
}

/**
 * Service-role Supabase client — bypasses Row Level Security.
 * Server-only (seeding/admin scripts). Never import this from client components.
 */
export function createServiceClient(): SupabaseClient {
  if (typeof window !== "undefined") {
    throw new Error(
      "createServiceClient() must not be called in the browser — it uses the service role key."
    );
  }

  const url = readEnv("NEXT_PUBLIC_SUPABASE_URL");
  const serviceRoleKey = readEnv("SUPABASE_SERVICE_ROLE_KEY");

  return createClient(url, serviceRoleKey, {
    auth: {
      persistSession: false,
      autoRefreshToken: false,
    },
  });
}
