"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { fieldSchema, MAX_FIELDS } from "@/lib/clients/fields";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { requireWorkspace } from "@/lib/workspace/current";

// Extra details belong to the workspace the server resolved for the user (requireWorkspace).
// Only owners and admins change them; Row Level Security checks the same again.

const NOT_ALLOWED = "Only owners and admins can change the client details.";
const NOT_FOUND = "That detail no longer exists. A teammate may have removed it.";
const GENERIC = "We couldn't save that. Check your connection and try again.";

async function editableFields() {
  const { membership } = await requireWorkspace("/more/fields");
  return membership.role === "member" ? null : membership.workspace.id;
}

/** Adds a detail, or renames one (its kind stays: answers already saved are in that kind). */
export async function saveClientField(id: string | null, input: { label: string; kind: string; choices?: string }): Promise<FormState> {
  const parsed = fieldSchema.safeParse(input);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  if (id !== null && !z.uuid().safeParse(id).success) return { status: "error", message: NOT_FOUND };
  const workspaceId = await editableFields();
  if (!workspaceId) return { status: "error", message: NOT_ALLOWED };

  const supabase = await createClient();
  const table = supabase.from("client_fields");
  // New details go after the ones already there.
  const { count } = id ? { count: 0 } : await supabase.from("client_fields").select("id", { count: "exact", head: true }).eq("workspace_id", workspaceId);
  const result = id
    ? await table.update({ label: parsed.data.label, choices: parsed.data.choices }).eq("id", id).eq("workspace_id", workspaceId).select("id")
    : await table.insert({ workspace_id: workspaceId, label: parsed.data.label, kind: parsed.data.kind, choices: parsed.data.choices, position: Math.min(100, count ?? 0) }).select("id");
  const { data, error } = result;
  if (error?.code === "23505") return { status: "error", fieldErrors: { label: `You already have a detail called “${parsed.data.label}”.` } };
  if (error?.message === "too_many_fields") return { status: "error", message: `A business can have up to ${MAX_FIELDS} extra details. Remove one first.` };
  if (error) return { status: "error", message: GENERIC };
  if (!data.length) return { status: "error", message: NOT_FOUND };
  refresh();
  return { status: "success" };
}

export async function deleteClientField(id: string): Promise<FormState> {
  if (!z.uuid().safeParse(id).success) return { status: "error", message: NOT_FOUND };
  const workspaceId = await editableFields();
  if (!workspaceId) return { status: "error", message: NOT_ALLOWED };
  const supabase = await createClient();
  const { error } = await supabase.from("client_fields").delete().eq("id", id).eq("workspace_id", workspaceId);
  if (error) return { status: "error", message: "We couldn't remove that. Check your connection and try again." };
  refresh();
  return { status: "success" };
}
