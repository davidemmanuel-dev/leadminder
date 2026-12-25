import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { QUOTATION_STATUSES, type QuotationStatus } from "@/lib/validation/quotation";

// Money and quantities are read as text, so the exact decimal is kept (ADR 0004).
const summaryRow = z.object({
  id: z.string(),
  number: z.number(),
  title: z.string(),
  status: z.enum(QUOTATION_STATUSES),
  currency: z.string(),
  total: z.string(),
  issue_date: z.string(),
  valid_until: z.string().nullable(),
  contact: z.object({ id: z.string(), full_name: z.string() }),
});
export type QuotationSummary = z.infer<typeof summaryRow>;

const SUMMARY = "id, number, title, status, currency, total::text, issue_date, valid_until, contact:contacts!inner(id, full_name)";

/** A deal's or a client's quotations, newest first. */
export async function listQuotations(workspaceId: string, by: { dealId: string } | { contactId: string }) {
  const supabase = await createClient();
  let query = supabase.from("quotations").select(SUMMARY).eq("workspace_id", workspaceId);
  query = "dealId" in by ? query.eq("deal_id", by.dealId) : query.eq("contact_id", by.contactId);
  const { data, error } = await query.order("number", { ascending: false }).limit(100);
  if (error) throw new Error("Could not load quotations");
  return z.array(summaryRow).parse(data);
}

export const QUOTATIONS_PAGE_SIZE = 50;

/**
 * Every quotation of the business, newest first, optionally only one status.
 * "Expired" also finds sent ones past their date, as the screens show them.
 */
export async function listAllQuotations(workspaceId: string, status: QuotationStatus | undefined, today: string) {
  const supabase = await createClient();
  let query = supabase.from("quotations").select(SUMMARY, { count: "exact" }).eq("workspace_id", workspaceId);
  if (status === "expired") query = query.or(`status.eq.expired,and(status.eq.sent,valid_until.lt.${today})`);
  else if (status === "sent") query = query.eq("status", "sent").or(`valid_until.is.null,valid_until.gte.${today}`);
  else if (status) query = query.eq("status", status);
  const { data, error, count } = await query.order("number", { ascending: false }).limit(QUOTATIONS_PAGE_SIZE);
  if (error) throw new Error("Could not load quotations");
  return { quotations: z.array(summaryRow).parse(data), total: count ?? 0 };
}

const itemRow = z.object({
  id: z.string(),
  position: z.number(),
  description: z.string(),
  quantity: z.string(),
  unit_price: z.string(),
  line_total: z.string(),
});
export type QuotationItem = z.infer<typeof itemRow>;

const quotationRow = summaryRow.extend({
  deal_id: z.string().nullable(),
  notes: z.string().nullable(),
  discount_type: z.enum(["amount", "percent"]).nullable(),
  discount_value: z.string(),
  tax_name: z.string(),
  tax_rate: z.string(),
  subtotal: z.string(),
  discount_amount: z.string(),
  tax_amount: z.string(),
  sent_at: z.string().nullable(),
  created_at: z.string(),
  pay_token: z.string().nullable(),
  paid_at: z.string().nullable(),
  contact: z.object({ id: z.string(), full_name: z.string(), company_name: z.string().nullable(), phone: z.string().nullable(), email: z.string().nullable() }),
  deal: z.object({ id: z.string(), title: z.string(), stage: z.string(), value: z.string().nullable(), currency: z.string() }).nullable(),
  items: z.array(itemRow),
});
export type Quotation = z.infer<typeof quotationRow>;

/** One quotation with its items, or null if it isn't in this workspace. */
export async function getQuotation(workspaceId: string, quotationId: string): Promise<Quotation | null> {
  if (!z.uuid().safeParse(quotationId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("quotations")
    .select(
      "id, number, title, status, currency, total::text, issue_date, valid_until, deal_id, notes, discount_type, discount_value::text, " +
        "tax_name, tax_rate::text, subtotal::text, discount_amount::text, tax_amount::text, sent_at, created_at, pay_token, paid_at, " +
        "contact:contacts!inner(id, full_name, company_name, phone, email), deal:deals(id, title, stage, value::text, currency), " +
        "items:quotation_items(id, position, description, quantity::text, unit_price::text, line_total::text)",
    )
    .eq("workspace_id", workspaceId)
    .eq("id", quotationId)
    .order("position", { referencedTable: "quotation_items" })
    .order("created_at", { referencedTable: "quotation_items" })
    .maybeSingle();
  if (error) throw new Error("Could not load the quotation");
  return data ? quotationRow.parse(data) : null;
}
