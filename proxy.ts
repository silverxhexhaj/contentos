import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";

/**
 * Next.js 16 renamed `middleware.ts` to `proxy.ts` (same runtime semantics,
 * see AGENTS.md). This refreshes the Supabase session cookie on every
 * request and gate-keeps unauthenticated access to the app.
 *
 * Fail closed in production when Supabase env is missing — never expose the
 * application shell without auth configuration.
 */
export async function proxy(request: NextRequest) {
  const { pathname } = request.nextUrl;
  const isAuthRoute = pathname.startsWith("/auth");
  const isLoginRoute = pathname === "/login";
  const isPublicReview =
    pathname.startsWith("/review") || pathname.startsWith("/api/review");
  const isConfigErrorRoute = pathname === "/config-error";

  const supabaseUrl = process.env.NEXT_PUBLIC_SUPABASE_URL;
  const anonKey = process.env.NEXT_PUBLIC_SUPABASE_ANON_KEY;
  const isProd = process.env.NODE_ENV === "production";

  if (!supabaseUrl || !anonKey) {
    if (isProd) {
      if (isConfigErrorRoute) {
        return NextResponse.next({ request });
      }
      const url = request.nextUrl.clone();
      url.pathname = "/config-error";
      return NextResponse.redirect(url);
    }
    // Local/dev without env: allow through so scaffolding still works.
    return NextResponse.next({ request });
  }

  let response = NextResponse.next({ request });

  const supabase = createServerClient(supabaseUrl, anonKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        for (const { name, value } of cookiesToSet) {
          request.cookies.set(name, value);
        }
        response = NextResponse.next({ request });
        for (const { name, value, options } of cookiesToSet) {
          response.cookies.set(name, value, options);
        }
      },
    },
  });

  const {
    data: { user },
  } = await supabase.auth.getUser();

  if (!user && !isLoginRoute && !isAuthRoute && !isPublicReview && !isConfigErrorRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/login";
    return NextResponse.redirect(url);
  }

  if (user && isLoginRoute) {
    const url = request.nextUrl.clone();
    url.pathname = "/home";
    return NextResponse.redirect(url);
  }

  return response;
}

export const config = {
  matcher: [
    /*
     * Match all request paths except:
     * - _next/static, _next/image (build assets)
     * - favicon.ico and other files in /public with an extension
     */
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp|ico)$).*)",
  ],
};
