"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { messageSchema } from "@/lib/validation/message";
import { requireWorkspace } from "@/lib/workspace/current";

// Messages and history belong to the workspace the server resolved for the
// user (requireWorkspace). Row Level Security checks membership again.

const GENERIC = "We couldn't save that. Check your connection and try again.";
const NOT_FOUND = "That message no longer exists. A teammate may have deleted it.";

/** Adds a message, or changes the one with this id. */
export async function saveMessage(id: string | null, input: { title: string; body: string }): Promise<FormState> {
  const parsed = messageSchema.safeParse(input);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  if (id !== null && !z.uuid().safeParse(id).success) return { status: "error", message: NOT_FOUND };

  const { membership } = await requireWorkspace("/more/messages");
  const workspaceId = membership.workspace.id;
  const table = (await createClient()).from("message_templates");
  const { data, error } = id
    ? await table.update(parsed.data).eq("id", id).eq("workspace_id", workspaceId).select("id")
    : await table.insert({ ...parsed.data, workspace_id: workspaceId }).select("id");
  if (error) return { status: "error", message: GENERIC };
  if (!data.length) return { status: "error", message: NOT_FOUND };
  refresh();
  return { status: "success" };
}

export async function deleteMessage(id: string): Promise<FormState> {
  if (!z.uuid().safeParse(id).success) return { status: "error", message: NOT_FOUND };
  const { membership } = await requireWorkspace("/more/messages");
  const supabase = await createClient();
  const { error } = await supabase.from("message_templates").delete().eq("id", id).eq("workspace_id", membership.workspace.id);
  if (error) return { status: "error", message: "We couldn't delete that. Check your connection and try again." };
  refresh();
  return { status: "success" };
}

/** Notes in the client's history that WhatsApp was opened. The app can't see whether the message was sent. */
export async function logWhatsApp(contactId: string, messageTitle: string | null): Promise<void> {
  const parsed = z
    .object({ contactId: z.uuid(), detail: z.string().trim().min(1).max(80).nullable() })
    .safeParse({ contactId, detail: messageTitle });
  if (!parsed.success) return;
  const { membership } = await requireWorkspace("/today");
  const supabase = await createClient();
  const { error } = await supabase.from("activities").insert({
    workspace_id: membership.workspace.id,
    contact_id: parsed.data.contactId,
    kind: "whatsapp",
    detail: parsed.data.detail,
  });
  if (error) throw new Error("Could not log the message");
  refresh();
}
