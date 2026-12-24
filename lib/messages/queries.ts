import "server-only";
import { createClient } from "@/lib/supabase/server";

export type MessageTemplate = { id: string; title: string; body: string };

/** The ready-made messages shared by the whole business, oldest first. */
export async function listMessages(workspaceId: string): Promise<MessageTemplate[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("message_templates")
    .select("id, title, body")
    .eq("workspace_id", workspaceId)
    .order("created_at")
    .limit(100);
  if (error) throw new Error("Could not load messages");
  return data;
}

/** The latest WhatsApp messages started with a contact. */
export async function listContactActivity(workspaceId: string, contactId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("activities")
    .select("id, kind, detail, created_at, deal_id, quotation_id")
    .eq("workspace_id", workspaceId)
    .eq("contact_id", contactId)
    .order("created_at", { ascending: false })
    .limit(60);
  if (error) throw new Error("Could not load history");
  return data;
}

/** A real client to show in the message preview. */
export async function sampleClientName(workspaceId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("contacts")
    .select("full_name")
    .eq("workspace_id", workspaceId)
    .order("created_at", { ascending: false })
    .limit(1)
    .maybeSingle();
  return data?.full_name ?? null;
}
