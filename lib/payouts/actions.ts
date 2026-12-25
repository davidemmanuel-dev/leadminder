"use server";

import { FunctionsHttpError } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import type { FormState } from "@/lib/auth/form-state";
import { getTier } from "@/lib/plans/queries";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";

/** Adds or changes the bank account customers pay into (owners and admins, on Max). */
export async function connectPayout(_prev: FormState, formData: FormData): Promise<FormState> {
  const bank = String(formData.get("bank") ?? "");
  const accountNumber = String(formData.get("accountNumber") ?? "").replace(/\s/g, "");
  const values = { bank, accountNumber };
  const { membership } = await requireWorkspace("/more/payouts");
  if (membership.role === "member") return { status: "error", message: "Only the owner or an admin can add the bank account.", values };
  if (!hasFeature(await getTier(membership.workspace.id), "pay_now")) return { status: "error", message: "Pay now is on Max. See the Plan page.", values };
  const [bankCode, ...nameParts] = bank.split("|");
  const fieldErrors: Record<string, string> = {};
  if (!bankCode || !nameParts.length) fieldErrors.bank = "Choose your bank.";
  if (!/^[0-9]{10}$/.test(accountNumber)) fieldErrors.accountNumber = "Enter your 10-digit account number.";
  if (Object.keys(fieldErrors).length) return { status: "error", fieldErrors, values };

  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("billing", {
    body: { action: "payout", workspaceId: membership.workspace.id, bankCode, bankName: nameParts.join("|"), accountNumber },
  });
  if (!error && typeof data?.accountName === "string") {
    revalidatePath("/more/payouts");
    return { status: "success", message: `Bank account added: ${data.accountName}. Customers can now pay your quotations.` };
  }
  const status = error instanceof FunctionsHttpError ? (error.context as Response).status : 0;
  if (status === 422) return { status: "error", fieldErrors: { accountNumber: "We couldn't find that account at this bank. Check the number and the bank." }, values };
  if (status === 403) return { status: "error", message: "Pay now is on Max. See the Plan page.", values };
  return { status: "error", message: "Payments aren't switched on for LeadMinder yet. Please try again later.", values };
}
