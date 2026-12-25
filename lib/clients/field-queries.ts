import "server-only";
import { createClient } from "@/lib/supabase/server";
import { FIELD_KINDS, type ClientField } from "@/lib/clients/fields";

/** The business's extra details, in the order they were made. Everyone in the business can read them. */
export async function listClientFields(workspaceId: string): Promise<ClientField[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("client_fields")
    .select("id, label, kind, choices")
    .eq("workspace_id", workspaceId)
    .order("position")
    .order("created_at")
    .limit(20);
  if (error) throw new Error("Could not load client details");
  return data.map((field) => ({ ...field, kind: (FIELD_KINDS as readonly string[]).includes(field.kind) ? (field.kind as ClientField["kind"]) : "text" }));
}

/** Every tag used on the business's clients, A to Z, for suggestions and the list filter. */
export async function listTags(workspaceId: string): Promise<string[]> {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contacts").select("tags").eq("workspace_id", workspaceId).limit(5000);
  if (error) throw new Error("Could not load tags");
  const seen = new Map<string, string>();
  for (const row of data) for (const tag of row.tags) if (!seen.has(tag.toLowerCase())) seen.set(tag.toLowerCase(), tag);
  return [...seen.values()].sort((a, b) => a.localeCompare(b));
}
