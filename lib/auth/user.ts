import "server-only";
import { redirect } from "next/navigation";
import { cache } from "react";
import { createClient } from "@/lib/supabase/server";

export type CurrentUser = {
  id: string;
  email: string;
  fullName: string;
  /** True once they have finished or skipped the first-time tour. */
  touredApp: boolean;
};

/**
 * Returns the signed-in user, verified from the session token, or null.
 * Uses getClaims(), which checks the token's signature. Never use getSession()
 * on the server to decide who someone is. Asked once per request: the layout
 * and the page share the answer.
 */
export const getCurrentUser = cache(async (): Promise<CurrentUser | null> => {
  const supabase = await createClient();
  const { data, error } = await supabase.auth.getClaims();
  if (error || !data?.claims?.sub) return null;

  const claims = data.claims;
  const metadata = (claims.user_metadata ?? {}) as Record<string, unknown>;
  const fullName = typeof metadata.full_name === "string" ? metadata.full_name : "";

  const touredApp = metadata.toured_app === true;

  return { id: claims.sub, email: claims.email ?? "", fullName, touredApp };
});

/** Returns the signed-in user, or sends the visitor to the login page. */
export async function requireUser(nextPath?: string): Promise<CurrentUser> {
  const user = await getCurrentUser();
  if (!user) {
    redirect(nextPath ? `/login?next=${encodeURIComponent(nextPath)}` : "/login");
  }
  return user;
}
