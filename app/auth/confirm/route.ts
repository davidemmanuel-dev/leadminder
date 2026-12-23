import type { EmailOtpType } from "@supabase/supabase-js";
import { type NextRequest, NextResponse } from "next/server";
import { safeNextPath } from "@/lib/auth/redirect";
import { createClient } from "@/lib/supabase/server";

const ALLOWED_TYPES: readonly EmailOtpType[] = ["email", "signup", "recovery", "email_change"];

/**
 * Handles links from Supabase emails (sign-up confirmation and password reset).
 *
 * - Supabase's default emails check the link themselves, then send the visitor
 *   here with a one-time `code`. Only the browser that asked for the email can
 *   exchange it for a session.
 * - Our own templates (supabase/templates/, needs custom SMTP) send a
 *   `token_hash`, which works in any browser.
 */
export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const code = searchParams.get("code");
  const tokenHash = searchParams.get("token_hash");
  const type = searchParams.get("type") as EmailOtpType | null;
  const isRecovery = type === "recovery";
  const next = safeNextPath(searchParams.get("next"), isRecovery ? "/reset-password" : "/today");
  const goTo = (path: string) => NextResponse.redirect(new URL(path, request.url), { status: 303 });

  if (code) {
    const supabase = await createClient();
    const { error } = await supabase.auth.exchangeCodeForSession(code);
    if (!error) return goTo(next);
    // Supabase only sends a code once the email is confirmed, so someone who
    // opened the link in another browser just needs to sign in.
    if (!isRecovery) return goTo("/login?confirmed=1");
  } else if (tokenHash && type && ALLOWED_TYPES.includes(type)) {
    const supabase = await createClient();
    const { error } = await supabase.auth.verifyOtp({ type, token_hash: tokenHash });
    if (!error) return goTo(next);
  }

  return goTo(isRecovery ? "/forgot-password?error=link" : "/login?error=link");
}
