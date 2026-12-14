import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";

/** Pages that need a signed-in user. The pages check again on the server; this is an early redirect. */
const PROTECTED_PREFIXES = ["/today", "/profile"];
/** Pages that make no sense once signed in. */
const SIGNED_OUT_ONLY = ["/login", "/register", "/forgot-password"];

function matches(pathname: string, prefixes: string[]) {
  return prefixes.some((prefix) => pathname === prefix || pathname.startsWith(`${prefix}/`));
}

export async function proxy(request: NextRequest) {
  const { url, publishableKey } = getSupabaseEnv();
  let supabaseResponse = NextResponse.next({
    request,
  });

  const supabase = createServerClient(url, publishableKey, {
    cookies: {
      getAll() {
        return request.cookies.getAll();
      },
      setAll(cookiesToSet) {
        cookiesToSet.forEach(({ name, value }) => request.cookies.set(name, value));

        supabaseResponse = NextResponse.next({
          request,
        });

        cookiesToSet.forEach(({ name, value, options }) =>
          supabaseResponse.cookies.set(name, value, options),
        );
      },
    },
  });

  // Do not add code between createServerClient and getClaims(): getClaims() refreshes
  // the session cookie when needed, and skipping it can sign users out at random.
  const { data } = await supabase.auth.getClaims();
  const isSignedIn = Boolean(data?.claims?.sub);
  const { pathname, search } = request.nextUrl;

  if (!isSignedIn && matches(pathname, PROTECTED_PREFIXES)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return redirectKeepingCookies(loginUrl, supabaseResponse);
  }

  if (isSignedIn && matches(pathname, SIGNED_OUT_ONLY)) {
    return redirectKeepingCookies(new URL("/today", request.url), supabaseResponse);
  }

  return supabaseResponse;
}

/** A redirect that still carries any refreshed session cookies. */
function redirectKeepingCookies(destination: URL, from: NextResponse) {
  const response = NextResponse.redirect(destination);
  from.cookies.getAll().forEach((cookie) => response.cookies.set(cookie));
  return response;
}

export const config = {
  matcher: [
    "/((?!_next/static|_next/image|favicon.ico|.*\\.(?:svg|png|jpg|jpeg|gif|webp)$).*)",
  ],
};
