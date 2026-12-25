import "server-only";
import { createClient } from "@/lib/supabase/server";

export type ClientForm = { slug: string; enabled: boolean; intro: string | null; ask_email: boolean };

/** The business's form, if it has made one. */
export async function getClientForm(workspaceId: string): Promise<ClientForm | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("client_forms").select("slug, enabled, intro, ask_email").eq("workspace_id", workspaceId).maybeSingle();
  return data;
}

/** What the public page shows, or null when the form is off, missing or not on Max. */
export async function getPublicForm(slug: string) {
  const supabase = await createClient();
  const { data } = await supabase.rpc("client_form_page", { form_slug: slug }).maybeSingle();
  return data;
}
