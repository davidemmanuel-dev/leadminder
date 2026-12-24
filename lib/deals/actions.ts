"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { DEAL_FIELDS, dealSchema, moveDealSchema, STAGE_LABELS, toDealRow } from "@/lib/validation/deal";
import { requireWorkspace } from "@/lib/workspace/current";

// Deals always go into, and are changed only within, the workspace the server
// resolved for the user (requireWorkspace). Row Level Security checks
// membership again in the database, and composite keys stop a deal from
// pointing at another workspace's contact or teammate.

const GENERIC = "Something went wrong. Please try again.";
const NOT_FOUND = "That deal no longer exists. It may have been deleted.";

function readDealForm(formData: FormData) {
  const values: Record<string, string> = {};
  for (const field of DEAL_FIELDS) {
    const value = formData.get(field);
    values[field] = typeof value === "string" ? value : "";
  }
  return values;
}

/** Friendly messages for database errors; raw errors are never shown. */
function databaseError(error: { code?: string; message?: string }, values: Record<string, string>): FormState {
  if (error.code === "23503") {
    // A composite foreign key failed: the contact or the owner isn't (or is no longer) in this workspace.
    if (error.message?.includes("owner")) {
      return { status: "error", fieldErrors: { ownerId: "That person is no longer in this workspace. Choose someone else." }, values };
    }
    return { status: "error", fieldErrors: { contactId: "That client no longer exists. Choose another." }, values };
  }
  if (error.code === "23514" || error.code === "22003") {
    return { status: "error", message: "Some details aren't in a format we can save. Please check them.", values };
  }
  return { status: "error", message: GENERIC, values };
}

function invalid(error: z.ZodError, values?: Record<string, string>): FormState {
  return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(error), values };
}

export async function createDeal(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readDealForm(formData);
  const parsed = dealSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { membership } = await requireWorkspace(`/deals/new?contact=${parsed.data.contactId}`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .insert({ ...toDealRow(parsed.data), workspace_id: membership.workspace.id })
    .select("id")
    .single();
  if (error || !data) return databaseError(error ?? {}, values);

  redirect(`/deals/${data.id}?saved=created`);
}

export async function updateDeal(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readDealForm(formData);
  const id = z.uuid().safeParse(formData.get("dealId"));
  if (!id.success) return { status: "error", message: NOT_FOUND, values };

  const parsed = dealSchema.safeParse(values);
  if (!parsed.success) return invalid(parsed.error, values);

  const { membership } = await requireWorkspace(`/deals/${id.data}/edit`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .update(toDealRow(parsed.data))
    .eq("id", id.data)
    .eq("workspace_id", membership.workspace.id)
    .select("id");
  if (error) return databaseError(error, values);
  if (!data?.length) return { status: "error", message: NOT_FOUND, values };

  redirect(`/deals/${id.data}?saved=updated`);
}

/** Moves a deal to another stage (from the board or the deal page) and stays on the page. */
export async function moveDeal(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = { stage: String(formData.get("stage") ?? ""), lostReason: String(formData.get("lostReason") ?? "") };
  const parsed = moveDealSchema.safeParse({ dealId: formData.get("dealId"), ...values });
  if (!parsed.success) {
    const error = parsed.error.issues[0];
    return { status: "error", message: error?.message ?? GENERIC, fieldErrors: toFieldErrors(parsed.error), values };
  }

  const { membership } = await requireWorkspace("/deals");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .update({ stage: parsed.data.stage, lost_reason: parsed.data.stage === "lost" ? parsed.data.lostReason : null })
    .eq("id", parsed.data.dealId)
    .eq("workspace_id", membership.workspace.id)
    .select("title");
  if (error) return { status: "error", message: GENERIC, values };
  if (!data?.length) {
    refresh();
    return { status: "error", message: NOT_FOUND };
  }

  refresh();
  return { status: "success", message: `“${data[0].title}” moved to ${STAGE_LABELS[parsed.data.stage]}.` };
}

export async function deleteDeal(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = z.uuid().safeParse(formData.get("dealId"));
  if (!id.success) return { status: "error", message: NOT_FOUND };

  const { membership } = await requireWorkspace("/deals");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .delete()
    .eq("id", id.data)
    .eq("workspace_id", membership.workspace.id)
    .select("id");
  if (error) return { status: "error", message: GENERIC };
  if (!data?.length) {
    refresh();
    return { status: "error", message: NOT_FOUND };
  }

  redirect("/deals?deleted=1");
}
