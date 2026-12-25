"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { todayIn } from "@/lib/format/date";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import {
  completeSchema,
  FOLLOW_UP_FIELDS,
  newFollowUpSchema,
  nextDueOn,
  returnPath,
  toFollowUpRow,
  updateFollowUpSchema,
} from "@/lib/validation/follow-up";
import { requireWorkspace } from "@/lib/workspace/current";

// Follow-ups are created and changed only within the workspace the server
// resolved for the user (requireWorkspace). Row Level Security checks
// membership again, and composite keys stop links to another workspace.

const GENERIC = "Something went wrong. Please try again.";
const NOT_FOUND = "That follow-up no longer exists. It may have been deleted.";
const ALREADY_DONE = "That follow-up was already finished or deleted. Refresh the page to see the latest.";

function readForm(formData: FormData) {
  const values: Record<string, string> = {};
  for (const field of FOLLOW_UP_FIELDS) {
    const value = formData.get(field);
    values[field] = typeof value === "string" ? value : "";
  }
  return values;
}

function databaseError(error: { code?: string; message?: string }, values: Record<string, string>): FormState {
  if (error.code === "23503") {
    if (error.message?.includes("assignee")) {
      return { status: "error", fieldErrors: { assigneeId: "That person is no longer in this workspace. Choose someone else." }, values };
    }
    return { status: "error", message: "That client or deal no longer exists.", values };
  }
  return { status: "error", message: GENERIC, values };
}

function invalid(error: z.ZodError, values: Record<string, string>): FormState {
  return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(error), values };
}

export async function createFollowUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData);
  const parsed = newFollowUpSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const about = new URLSearchParams({ contact: parsed.data.contactId, ...(parsed.data.dealId && { deal: parsed.data.dealId }) });
  const { membership } = await requireWorkspace(`/follow-ups/new?${about}`);
  const supabase = await createClient();
  const { error } = await supabase.from("follow_ups").insert({
    ...toFollowUpRow(parsed.data),
    contact_id: parsed.data.contactId,
    deal_id: parsed.data.dealId ?? null,
    workspace_id: membership.workspace.id,
  });
  if (error) return databaseError(error, values);
  redirect(`/contacts/${parsed.data.contactId}?saved=follow-up`);
}

export async function updateFollowUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readForm(formData);
  const id = z.uuid().safeParse(formData.get("followUpId"));
  if (!id.success) return { status: "error", message: NOT_FOUND, values };
  const parsed = updateFollowUpSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { membership } = await requireWorkspace(`/follow-ups/${id.data}/edit`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follow_ups")
    .update(toFollowUpRow(parsed.data))
    .eq("id", id.data)
    .eq("workspace_id", membership.workspace.id)
    .select("contact_id");
  if (error) return databaseError(error, values);
  if (!data?.length) return { status: "error", message: NOT_FOUND, values };
  redirect(`/contacts/${data[0].contact_id}?saved=follow-up`);
}

export async function deleteFollowUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = z.uuid().safeParse(formData.get("followUpId"));
  if (!id.success) return { status: "error", message: NOT_FOUND };

  const { membership } = await requireWorkspace("/today");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follow_ups")
    .delete()
    .eq("id", id.data)
    .eq("workspace_id", membership.workspace.id)
    .select("contact_id");
  if (error) return { status: "error", message: GENERIC };
  if (!data?.length) return { status: "error", message: NOT_FOUND };
  redirect(`/contacts/${data[0].contact_id}?saved=follow-up-deleted`);
}

/** Marks a follow-up done and, unless told otherwise, schedules the next one. */
export async function completeFollowUp(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { outcome: String(formData.get("outcome") ?? ""), nextDate: String(formData.get("nextDate") ?? "") };
  const parsed = completeSchema.safeParse({ followUpId: formData.get("followUpId"), next: formData.get("next"), ...values });
  if (!parsed.success) {
    return { status: "error", message: parsed.error.issues[0]?.message ?? GENERIC, fieldErrors: toFieldErrors(parsed.error), values };
  }

  const { membership } = await requireWorkspace(returnPath(formData.get("from")));
  const supabase = await createClient();
  // "Stop repeating": the follow-up stops repeating first, so finishing it adds nothing new.
  if (parsed.data.next === "stop") {
    await supabase.from("follow_ups").update({ repeat_every: null }).eq("id", parsed.data.followUpId).eq("workspace_id", membership.workspace.id);
  }
  const { data: nextId, error } = await supabase.rpc("complete_follow_up", {
    target_follow_up_id: parsed.data.followUpId,
    next_due_on: nextDueOn(parsed.data, todayIn(membership.workspace.timezone)),
    outcome_note: parsed.data.outcome,
  });
  if (error) return { status: "error", message: error.code === "P0002" ? ALREADY_DONE : GENERIC, values };

  const params = new URLSearchParams({ done: parsed.data.followUpId });
  if (nextId) params.set("next", nextId);
  redirect(`${returnPath(formData.get("from"))}?${params}`);
}

/** Puts a finished follow-up back, and removes the next one made with it. */
export async function undoCompleteFollowUp(followUpId: string, nextId: string | null): Promise<FormState> {
  const ids = z.object({ followUpId: z.uuid(), nextId: z.uuid().nullable() }).safeParse({ followUpId, nextId });
  if (!ids.success) return { status: "error", message: NOT_FOUND };

  await requireWorkspace("/today");
  const supabase = await createClient();
  const { error } = await supabase.rpc("undo_complete_follow_up", {
    target_follow_up_id: ids.data.followUpId,
    next_follow_up_id: ids.data.nextId ?? undefined,
  });
  if (error) return { status: "error", message: error.code === "P0002" ? "That was already undone." : GENERIC };
  refresh();
  return { status: "success" };
}
