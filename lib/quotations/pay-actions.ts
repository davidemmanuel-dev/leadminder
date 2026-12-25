"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { redirect } from "next/navigation";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { createClient } from "@/lib/supabase/server";
import { LIVE_SITE } from "@/lib/site";
import { requireWorkspace } from "@/lib/workspace/current";

const LINK_ERRORS: Record<string, string> = {
  plan_feature: "Pay now is on Max. See the Plan page.",
  no_payout_account: "Add your bank account first, so customers' payments reach you.",
  pay_currency: "Pay now works for quotations in naira.",
  pay_empty: "Add what you're offering first: the total is ₦0.",
  pay_closed: "This quotation was rejected or has expired.",
};

/** Makes (or finds) the quotation's private Pay now link. */
export async function getPayLink(quotationId: string): Promise<FormState> {
  if (!z.uuid().safeParse(quotationId).success) return { status: "error", message: "That quotation no longer exists." };
  await requireWorkspace(`/quotations/${quotationId}`);
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("quotation_pay_link", { target_quotation_id: quotationId });
  if (error || typeof data !== "string") return { status: "error", message: LINK_ERRORS[error?.message ?? ""] ?? "Something went wrong. Please try again." };
  return { status: "success", values: { link: `${LIVE_SITE}/pay/${data}` } };
}

/** A customer, from the private link, goes to Paystack to pay. */
export async function startPayment(_prev: FormState, formData: FormData): Promise<FormState> {
  const token = String(formData.get("token") ?? "");
  const email = String(formData.get("email") ?? "").trim();
  const values = { email };
  if (!/^[0-9a-f]{40}$/.test(token)) return { status: "error", message: "This payment link isn't right. Ask the business for a new one.", values };
  if (!/^[^@\s]+@[^@\s]+\.[^@\s]+$/.test(email) || email.length > 254) return { status: "error", fieldErrors: { email: "Enter your email address, for your receipt." }, values };
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("billing", { body: { action: "pay", token, email } });
  const url = typeof data?.url === "string" && data.url.startsWith("https://") ? data.url : null;
  if (!error && url) redirect(url);
  const status = error instanceof FunctionsHttpError ? (error.context as Response).status : 0;
  if (status === 409) return { status: "error", message: "This quotation can't be paid here. It may already be paid; please contact the business.", values };
  return { status: "error", message: "Payments aren't working right now. Please try again in a few minutes.", values };
}
