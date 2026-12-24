"use server";

import { requireUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";

/** Remembers, on their account, that this person finished or skipped the first-time tour, so it doesn't show on their other devices. */
export async function finishTour(): Promise<void> {
  const user = await requireUser("/today");
  if (user.touredApp) return;
  const supabase = await createClient();
  const { error } = await supabase.auth.updateUser({ data: { toured_app: true } });
  // The flag is read from the session token, so get a fresh one. If saving failed, the browser still remembers.
  if (!error) await supabase.auth.refreshSession();
}
