import "server-only";
import { createClient } from "@/lib/supabase/server";

export type PriceItem = { id: string; name: string; unit_price: string; note: string | null };

/** The business's products and services, A to Z. Everyone in the business can read them. */
export async function listPriceItems(workspaceId: string): Promise<PriceItem[]> {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("price_items")
    .select("id, name, unit_price, note")
    .eq("workspace_id", workspaceId)
    .order("name")
    .limit(500);
  if (error) throw new Error("Could not load the price list");
  // Money stays an exact decimal string (ADR 0004).
  return data.map((item) => ({ ...item, unit_price: String(item.unit_price) }));
}
