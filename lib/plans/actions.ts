"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";

const NOT_READY = "Payments aren't switched on for LeadMinder yet. Please try again later.";

/** Asks the billing function for a Paystack page, then sends the person there. */
async function goToPaystack(action: "checkout" | "manage"): Promise<FormState> {
  const { membership } = await requireWorkspace("/more/plan");
  if (membership.role === "member") return { status: "error", message: "Only the owner or an admin can change the plan." };
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("billing", { body: { action, workspaceId: membership.workspace.id } });
  const url = typeof data?.url === "string" && data.url.startsWith("https://") ? data.url : null;
  if (!error && url) redirect(url);
  const status = error instanceof FunctionsHttpError ? (error.context as Response).status : 0;
  if (status === 409) return { status: "error", message: "Your business is already on the paid plan." };
  if (status === 403) return { status: "error", message: "Only the owner or an admin can change the plan." };
  if (status === 404 && action === "manage") return { status: "error", message: "We couldn't find your subscription. If you just paid, wait a minute and try again." };
  return { status: "error", message: NOT_READY };
}

export async function startUpgrade(): Promise<FormState> {
  return goToPaystack("checkout");
}

export async function manageSubscription(): Promise<FormState> {
  return goToPaystack("manage");
}
