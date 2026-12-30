import { createServerClient } from "@supabase/ssr";
import { NextResponse, type NextRequest } from "next/server";
import { getSupabaseEnv } from "@/lib/supabase/env";
import { PENDING_INVITE_COOKIE } from "@/lib/workspace/active";

/** Pages that need a signed-in user. The pages check again on the server; this is an early redirect. */
const PROTECTED_PREFIXES = ["/today", "/contacts", "/deals", "/quotations", "/follow-ups", "/more", "/business", "/reports", "/profile", "/team", "/onboarding"];
/** Invitation links: /invite/<64 hex characters>. */
const INVITE_PATH = /^\/invite\/([0-9a-f]{64})$/;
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

  // A save (Server Action) can't follow a redirect from here: the browser would show
  // "We couldn't load this page". Let it through; every action checks the user itself
  // and sends signed-out people to sign in. The same goes for an old sign-in tab used
  // after signing in on another one: signing in again there is fine.
  const isAction = request.method === "POST" && request.headers.has("next-action");

  if (!isSignedIn && !isAction && matches(pathname, PROTECTED_PREFIXES)) {
    const loginUrl = new URL("/login", request.url);
    loginUrl.searchParams.set("next", `${pathname}${search}`);
    return redirectKeepingCookies(loginUrl, supabaseResponse);
  }

  if (isSignedIn && !isAction && matches(pathname, SIGNED_OUT_ONLY)) {
    return redirectKeepingCookies(new URL("/today", request.url), supabaseResponse);
  }

  // Remember an invitation opened while signed out, so that after registering and
  // confirming their email the person is offered it again (see /onboarding).
  // The token alone grants nothing: accepting it requires the invited email address.
  const invite = INVITE_PATH.exec(pathname);
  if (invite && !isSignedIn) {
    supabaseResponse.cookies.set(PENDING_INVITE_COOKIE, invite[1], {
      httpOnly: true,
      sameSite: "lax",
      secure: process.env.NODE_ENV === "production",
      path: "/",
      maxAge: 60 * 60 * 24 * 7,
    });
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
    "/((?!_next/static|_next/image|favicon.ico|sw\\.js$|offline\\.html$|.*\\.(?:svg|png|jpg|jpeg|gif|webp|mp4)$).*)",
  ],
};
