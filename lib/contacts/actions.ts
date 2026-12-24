"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { todayIn } from "@/lib/format/date";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { CONTACT_FIELDS, contactSchema, toContactRow } from "@/lib/validation/contact";
import { DEFAULT_FOLLOW_UP_TITLE, firstFollowUpSchema } from "@/lib/validation/follow-up";
import { requireWorkspace } from "@/lib/workspace/current";
import { addDays } from "@/supabase/functions/_shared/due";

// Contacts always go into, and are changed only within, the workspace the
// server resolved for the user (requireWorkspace). Row Level Security checks
// membership again in the database.

const GENERIC = "Something went wrong. Please try again.";
const NOT_FOUND = "That client no longer exists. It may have been deleted.";

function readContactForm(formData: FormData) {
  const values: Record<string, string> = {};
  for (const field of CONTACT_FIELDS) {
    const value = formData.get(field);
    values[field] = typeof value === "string" ? value : "";
  }
  return values;
}

/** Friendly messages for database errors; raw errors are never shown. */
function databaseError(error: { code?: string }, values: Record<string, string>): FormState {
  if (error.code === "23503") {
    return { status: "error", fieldErrors: { ownerId: "That person is no longer in this workspace. Choose someone else." }, values };
  }
  if (error.code === "23514") {
    return { status: "error", message: "Some details aren't in a format we can save. Please check them.", values };
  }
  return { status: "error", message: GENERIC, values };
}

export async function createContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const followUp = firstFollowUpSchema.parse(formData.get("followUp"));
  const values = { ...readContactForm(formData), followUp };
  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };
  }

  const { user, membership } = await requireWorkspace("/contacts/new");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .insert({ ...toContactRow(parsed.data), workspace_id: membership.workspace.id })
    .select("id")
    .single();
  if (error || !data) return databaseError(error ?? {}, values);

  if (followUp !== "none") {
    const { error: followUpError } = await supabase.from("follow_ups").insert({
      workspace_id: membership.workspace.id,
      contact_id: data.id,
      title: DEFAULT_FOLLOW_UP_TITLE,
      due_on: addDays(todayIn(membership.workspace.timezone), Number(followUp)),
      assignee_id: parsed.data.ownerId ?? user.id,
    });
    // The client is safely saved, so say what is missing instead of failing the whole form.
    if (followUpError) redirect(`/contacts/${data.id}?saved=no-follow-up`);
  }
  redirect(`/contacts/${data.id}?saved=created`);
}

export async function updateContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const values = readContactForm(formData);
  const id = z.uuid().safeParse(formData.get("contactId"));
  if (!id.success) return { status: "error", message: NOT_FOUND, values };

  const parsed = contactSchema.safeParse(values);
  if (!parsed.success) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };
  }

  const { membership } = await requireWorkspace(`/contacts/${id.data}/edit`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .update(toContactRow(parsed.data))
    .eq("id", id.data)
    .eq("workspace_id", membership.workspace.id)
    .select("id");
  if (error) return databaseError(error, values);
  if (!data?.length) return { status: "error", message: NOT_FOUND, values };

  redirect(`/contacts/${id.data}?saved=updated`);
}

export async function deleteContact(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = z.uuid().safeParse(formData.get("contactId"));
  if (!id.success) return { status: "error", message: NOT_FOUND };

  const { membership } = await requireWorkspace("/contacts");
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .delete()
    .eq("id", id.data)
    .eq("workspace_id", membership.workspace.id)
    .select("id");
  if (error) return { status: "error", message: GENERIC };
  if (!data?.length) {
    refresh();
    return { status: "error", message: NOT_FOUND };
  }

  redirect("/contacts?deleted=1");
}
