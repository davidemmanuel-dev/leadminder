"use server";

import { refresh } from "next/cache";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { readFields, toFieldErrors } from "@/lib/validation/auth";
import { ITEM_FIELDS, itemSchema, QUOTATION_FIELDS, QUOTATION_STATUSES, quotationSchema, STATUS_LABELS } from "@/lib/validation/quotation";
import { requireWorkspace } from "@/lib/workspace/current";

// Quotations are always made in, and changed only within, the workspace the
// server resolved for the person (requireWorkspace). Row Level Security checks
// membership again, composite keys stop links to another business's clients or
// deals, and the database alone sets numbers and totals (ADR 0004).

const GENERIC = "Something went wrong. Please try again.";
const GONE = "That quotation no longer exists. It may have been deleted.";
const LOCKED = "This quotation is accepted or rejected, so its items can't change. Make a new one instead.";

const idOf = (formData: FormData, name: string) => z.uuid().safeParse(formData.get(name));

function failed(error: { code?: string; message?: string } | null, values?: Record<string, string>): FormState {
  if (error?.message === "quotation_locked") return { status: "error", message: LOCKED, values };
  if (error?.code === "23514" || error?.code === "22003") return { status: "error", message: "Some details aren't in a format we can save. Please check them.", values };
  return { status: "error", message: GENERIC, values };
}

/** Starts a quotation for a deal (or just a client) and opens it. */
export async function createQuotation(_prev: FormState, formData: FormData): Promise<FormState> {
  const dealId = idOf(formData, "dealId");
  const contactId = idOf(formData, "contactId");
  const { membership } = await requireWorkspace(dealId.success ? `/deals/${dealId.data}` : "/contacts");
  const workspaceId = membership.workspace.id;
  const supabase = await createClient();

  let row: { contact_id: string; deal_id: string | null; title: string } | null = null;
  if (dealId.success) {
    const { data } = await supabase.from("deals").select("id, contact_id, title").eq("workspace_id", workspaceId).eq("id", dealId.data).maybeSingle();
    if (data) row = { contact_id: data.contact_id, deal_id: data.id, title: data.title };
  } else if (contactId.success) {
    const { data } = await supabase.from("contacts").select("id, full_name").eq("workspace_id", workspaceId).eq("id", contactId.data).maybeSingle();
    if (data) row = { contact_id: data.id, deal_id: null, title: `Quotation for ${data.full_name}`.slice(0, 200) };
  }
  if (!row) return { status: "error", message: "That deal or client no longer exists." };

  const { data, error } = await supabase.from("quotations").insert({ ...row, workspace_id: workspaceId }).select("id").single();
  if (error || !data) return failed(error);
  redirect(`/quotations/${data.id}?saved=created`);
}

/** Title, valid-until date, notes, discount and tax. */
export async function saveQuotation(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, QUOTATION_FIELDS);
  const values = Object.fromEntries(QUOTATION_FIELDS.map((f) => [f, raw[f] ?? ""]));
  const id = idOf(formData, "quotationId");
  if (!id.success) return { status: "error", message: GONE, values };
  const parsed = quotationSchema.safeParse({ ...values, discountType: values.discountType || "none" });
  if (!parsed.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };

  const { membership } = await requireWorkspace(`/quotations/${id.data}`);
  const q = parsed.data;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quotations")
    .update({
      title: q.title,
      valid_until: q.validUntil,
      notes: q.notes,
      discount_type: q.discountType === "none" ? null : q.discountType,
      // Sent as exact decimal strings; the database stores them (ADR 0004).
      discount_value: q.discountValue as unknown as number,
      tax_name: q.taxName,
      tax_rate: q.taxRate as unknown as number,
    })
    .eq("workspace_id", membership.workspace.id)
    .eq("id", id.data)
    .select("id");
  if (error) return failed(error, values);
  if (data.length === 0) return { status: "error", message: GONE, values };
  refresh();
  return { status: "success", message: "Quotation saved." };
}

/** Adds an item at the end, or changes one when an itemId is sent. */
export async function saveItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const raw = readFields(formData, ITEM_FIELDS);
  const values = Object.fromEntries(ITEM_FIELDS.map((f) => [f, raw[f] ?? ""]));
  const quotationId = idOf(formData, "quotationId");
  const itemId = idOf(formData, "itemId");
  if (!quotationId.success) return { status: "error", message: GONE, values };
  const parsed = itemSchema.safeParse(values);
  if (!parsed.success) return { status: "error", message: "Please fix the highlighted fields.", fieldErrors: toFieldErrors(parsed.error), values };

  const { membership } = await requireWorkspace(`/quotations/${quotationId.data}`);
  const workspaceId = membership.workspace.id;
  const item = {
    description: parsed.data.description,
    quantity: parsed.data.quantity as unknown as number,
    unit_price: parsed.data.unitPrice as unknown as number,
  };
  const supabase = await createClient();
  if (itemId.success) {
    const { data, error } = await supabase
      .from("quotation_items")
      .update(item)
      .eq("workspace_id", workspaceId)
      .eq("quotation_id", quotationId.data)
      .eq("id", itemId.data)
      .select("id");
    if (error) return failed(error, values);
    if (data.length === 0) return { status: "error", message: "That item no longer exists.", values };
  } else {
    const { count } = await supabase
      .from("quotation_items")
      .select("id", { count: "exact", head: true })
      .eq("workspace_id", workspaceId)
      .eq("quotation_id", quotationId.data);
    const { error } = await supabase
      .from("quotation_items")
      .insert({ ...item, workspace_id: workspaceId, quotation_id: quotationId.data, position: count ?? 0 });
    if (error) return failed(error.code === "23503" ? { message: "gone" } : error, values);
  }
  refresh();
  return { status: "success", message: itemId.success ? "Item saved." : "Item added." };
}

export async function removeItem(_prev: FormState, formData: FormData): Promise<FormState> {
  const itemId = idOf(formData, "itemId");
  if (!itemId.success) return { status: "error", message: GENERIC };
  const { membership } = await requireWorkspace("/today");
  const supabase = await createClient();
  const { error } = await supabase.from("quotation_items").delete().eq("workspace_id", membership.workspace.id).eq("id", itemId.data);
  if (error) return failed(error);
  refresh();
  return { status: "success", message: "Item removed." };
}

const statusSchema = z.enum(QUOTATION_STATUSES);

/** Draft → Sent → Accepted or Rejected (or Expired). */
export async function setQuotationStatus(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = idOf(formData, "quotationId");
  const status = statusSchema.safeParse(formData.get("status"));
  if (!id.success || !status.success) return { status: "error", message: GENERIC };
  const { membership } = await requireWorkspace(`/quotations/${id.data}`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quotations")
    .update({ status: status.data })
    .eq("workspace_id", membership.workspace.id)
    .eq("id", id.data)
    .select("id");
  if (error) return failed(error);
  if (data.length === 0) return { status: "error", message: GONE };
  refresh();
  return { status: "success", message: `Marked as ${STATUS_LABELS[status.data].toLowerCase()}.` };
}

export async function deleteQuotation(_prev: FormState, formData: FormData): Promise<FormState> {
  const id = idOf(formData, "quotationId");
  if (!id.success) return { status: "error", message: GONE };
  const { membership } = await requireWorkspace(`/quotations/${id.data}`);
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quotations")
    .delete()
    .eq("workspace_id", membership.workspace.id)
    .eq("id", id.data)
    .select("deal_id, contact_id");
  if (error) return failed(error);
  const gone = data[0];
  if (!gone) return { status: "error", message: GONE };
  redirect(gone.deal_id ? `/deals/${gone.deal_id}?saved=quote-deleted` : `/contacts/${gone.contact_id}?saved=quote-deleted`);
}
