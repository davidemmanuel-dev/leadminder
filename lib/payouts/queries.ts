import "server-only";
import { createClient } from "@/lib/supabase/server";

export type PayoutAccount = { bank_name: string; account_name: string; account_last4: string };

/** Where the business's customers' payments go, if it has added a bank account. */
export async function getPayoutAccount(workspaceId: string): Promise<PayoutAccount | null> {
  const supabase = await createClient();
  const { data } = await supabase.from("payout_accounts").select("bank_name, account_name, account_last4").eq("workspace_id", workspaceId).maybeSingle();
  return data;
}

/** Nigerian banks from Paystack, through the billing function. Null when payments aren't switched on. */
export async function listBanks(workspaceId: string): Promise<{ name: string; code: string }[] | null> {
  const supabase = await createClient();
  const { data, error } = await supabase.functions.invoke("billing", { body: { action: "banks", workspaceId } });
  if (error || !Array.isArray(data?.banks)) return null;
  return data.banks;
}
