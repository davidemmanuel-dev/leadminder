import "server-only";
import { createClient } from "@/lib/supabase/server";

/** Someone's own morning summary setting. Off, at 7:00 am, until they choose. */
export async function getSummarySetting(workspaceId: string, userId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("morning_summaries")
    .select("enabled, send_at")
    .eq("workspace_id", workspaceId)
    .eq("user_id", userId)
    .maybeSingle();
  if (error) throw new Error("Could not load the morning summary setting");
  return { enabled: data?.enabled ?? false, sendAt: data?.send_at.slice(0, 5) ?? "07:00" };
}
