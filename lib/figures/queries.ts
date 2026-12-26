import "server-only";
import { createClient } from "@/lib/supabase/server";
import { figuresRow, type Figures } from "@/lib/figures/figures";

/** The figures at the top of Today and Quotations, worked out by the database (members only). */
export async function getFigures(workspaceId: string): Promise<Figures> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("workspace_figures", { target_workspace_id: workspaceId });
  if (error) throw new Error("Could not load the figures.");
  return figuresRow.parse(data);
}
