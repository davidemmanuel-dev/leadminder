"use server";

import { planLimitMessage } from "@/lib/plans/limits";
import { refresh } from "next/cache";
import { listClientFields } from "@/lib/clients/field-queries";
import { checkDetails, cleanTags } from "@/lib/clients/fields";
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
  // Tags (one per line) and the answers to the business's extra details ("detail-<id>").
  const tags = formData.get("tags");
  values.tags = typeof tags === "string" ? tags : "";
  for (const [key, value] of formData) if (key.startsWith("detail-") && typeof value === "string") values[key] = value;
  return values;
}

/** Tags and extra details, checked against this business's details. Errors go next to their boxes. */
async function readExtras(workspaceId: string, values: Record<string, string>) {
  const fields = await listClientFields(workspaceId);
  const tags = cleanTags(values.tags);
  const answers = Object.fromEntries(fields.map((field) => [field.id, values[`detail-${field.id}`]]));
  const { details, errors } = checkDetails(fields, answers);
  const fieldErrors: Record<string, string> = Object.fromEntries(Object.entries(errors).map(([id, message]) => [`detail-${id}`, message]));
  if (tags.error) fieldErrors.tags = tags.error;
  return { tags: tags.tags, details, fieldErrors };
}

/** Friendly messages for database errors; raw errors are never shown. */
function databaseError(error: { code?: string; message?: string }, values: Record<string, string>): FormState {
  const full = planLimitMessage(error);
  if (full) return { status: "error", message: full, values };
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
  const { user, membership } = await requireWorkspace("/contacts/new");
  const parsed = contactSchema.safeParse(values);
  const extras = await readExtras(membership.workspace.id, values);
  if (!parsed.success || Object.keys(extras.fieldErrors).length) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { ...(parsed.success ? {} : toFieldErrors(parsed.error)), ...extras.fieldErrors }, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .insert({ ...toContactRow(parsed.data), tags: extras.tags, details: extras.details, workspace_id: membership.workspace.id })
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

  const { membership } = await requireWorkspace(`/contacts/${id.data}/edit`);
  const parsed = contactSchema.safeParse(values);
  const extras = await readExtras(membership.workspace.id, values);
  if (!parsed.success || Object.keys(extras.fieldErrors).length) {
    return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: { ...(parsed.success ? {} : toFieldErrors(parsed.error)), ...extras.fieldErrors }, values };
  }

  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .update({ ...toContactRow(parsed.data), tags: extras.tags, details: extras.details })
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
