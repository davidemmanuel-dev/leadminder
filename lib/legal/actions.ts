"use server";

import { refresh } from "next/cache";
import { requireUser } from "@/lib/auth/user";
import { TERMS_VERSION } from "@/lib/legal/info";
import { createClient } from "@/lib/supabase/server";

/** Records, on the account, that this person agreed to the current Terms and Privacy Policy, and when. */
export async function acceptTerms(): Promise<{ ok: boolean }> {
  await requireUser("/today");
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { accepted_terms_version: TERMS_VERSION, accepted_terms_at: new Date().toISOString() } });
  if (error) return { ok: false };
  // The version is read from the session token, so get a fresh one.
  await supabase.auth.refreshSession();
  refresh();
  return { ok: true };
}
