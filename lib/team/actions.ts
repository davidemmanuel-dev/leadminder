"use server";

import { revalidatePath } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { getTier } from "@/lib/plans/queries";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";

const input = z.object({ kind: z.enum(["contact", "deal"]), id: z.uuid(), ownerId: z.uuid() });

/**
 * Hands a client or a deal to a teammate (Max). A client's open follow-ups go with them, so the
 * new person sees them on Today. The database only accepts people in this business.
 */
export async function passTo(raw: { kind: "contact" | "deal"; id: string; ownerId: string }): Promise<FormState> {
  const parsed = input.safeParse(raw);
  if (!parsed.success) return { status: "error", message: "Choose someone from your team." };
  const { kind, id, ownerId } = parsed.data;
  const { membership } = await requireWorkspace(kind === "contact" ? `/contacts/${id}` : `/deals/${id}`);
  const workspaceId = membership.workspace.id;
  if (!hasFeature(await getTier(workspaceId), "team_results")) return { status: "error", message: "Passing work to a teammate is on Max. See the Plan page." };

  const supabase = await createClient();
  const table = kind === "contact" ? "contacts" : "deals";
  const { data, error } = await supabase.from(table).update({ owner_id: ownerId }).eq("id", id).eq("workspace_id", workspaceId).select("id");
  if (error?.code === "23503") return { status: "error", message: "That person is no longer in this business." };
  if (error || !data?.length) return { status: "error", message: "Something went wrong. Please try again." };
  if (kind === "contact") {
    await supabase.from("follow_ups").update({ assignee_id: ownerId }).eq("workspace_id", workspaceId).eq("contact_id", id).eq("done", false);
  }
  revalidatePath(kind === "contact" ? `/contacts/${id}` : `/deals/${id}`);
  return { status: "success" };
}
