"use server";

import { refresh } from "next/cache";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { toFieldErrors } from "@/lib/validation/auth";
import { priceItemSchema, type PriceItemInput } from "@/lib/validation/price-item";
import { requireWorkspace } from "@/lib/workspace/current";

// The price list belongs to the workspace the server resolved for the user (requireWorkspace).
// Only owners and admins change it; Row Level Security checks the same again.

const NOT_ALLOWED = "Only owners and admins can change the price list.";
const NOT_FOUND = "That item is no longer in the price list. A teammate may have removed it.";
const GENERIC = "We couldn't save that. Check your connection and try again.";

async function editablePriceList() {
  const { membership } = await requireWorkspace("/more/prices");
  return membership.role === "member" ? null : membership.workspace.id;
}

/** Adds an item, or changes the one with this id. */
export async function savePriceItem(id: string | null, input: PriceItemInput): Promise<FormState> {
  const parsed = priceItemSchema.safeParse(input);
  if (!parsed.success) return { status: "error", fieldErrors: toFieldErrors(parsed.error) };
  if (id !== null && !z.uuid().safeParse(id).success) return { status: "error", message: NOT_FOUND };
  const workspaceId = await editablePriceList();
  if (!workspaceId) return { status: "error", message: NOT_ALLOWED };

  const row = { name: parsed.data.name, unit_price: parsed.data.unitPrice as unknown as number, note: parsed.data.note };
  const table = (await createClient()).from("price_items");
  const { data, error } = id
    ? await table.update(row).eq("id", id).eq("workspace_id", workspaceId).select("id")
    : await table.insert({ ...row, workspace_id: workspaceId }).select("id");
  if (error?.code === "23505") return { status: "error", fieldErrors: { name: `“${parsed.data.name}” is already in your price list.` } };
  if (error) return { status: "error", message: GENERIC };
  if (!data.length) return { status: "error", message: NOT_FOUND };
  refresh();
  return { status: "success" };
}

export async function deletePriceItem(id: string): Promise<FormState> {
  if (!z.uuid().safeParse(id).success) return { status: "error", message: NOT_FOUND };
  const workspaceId = await editablePriceList();
  if (!workspaceId) return { status: "error", message: NOT_ALLOWED };
  const supabase = await createClient();
  const { error } = await supabase.from("price_items").delete().eq("id", id).eq("workspace_id", workspaceId);
  if (error) return { status: "error", message: "We couldn't remove that. Check your connection and try again." };
  refresh();
  return { status: "success" };
}
