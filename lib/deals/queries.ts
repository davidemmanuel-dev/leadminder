import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { OPEN_STAGES, STAGES, type DealFilters, type Stage } from "@/lib/validation/deal";

export const DEALS_PAGE_SIZE = 25;
/** The board shows at most this many open deals, and this many recent won and lost ones. */
export const BOARD_OPEN_LIMIT = 300;
export const BOARD_CLOSED_LIMIT = 10;

const dealRow = z.object({
  id: z.string(),
  contact_id: z.string(),
  title: z.string(),
  service: z.string().nullable(),
  // Read as text so the exact decimal is kept (ADR 0004).
  value: z.string().nullable(),
  currency: z.string(),
  expected_close_date: z.string().nullable(),
  stage: z.enum(STAGES),
  lost_reason: z.string().nullable(),
  owner_id: z.string().nullable(),
  stage_changed_at: z.string(),
  closed_at: z.string().nullable(),
  created_at: z.string(),
  updated_at: z.string(),
  contact: z.object({ id: z.string(), full_name: z.string() }),
});

export type Deal = z.infer<typeof dealRow>;

const COLUMNS =
  "id, contact_id, title, service, value::text, currency, expected_close_date, stage, lost_reason, owner_id, " +
  "stage_changed_at, closed_at, created_at, updated_at, contact:contacts!inner(id, full_name)";

/**
 * One page of the workspace's deals, most recently changed first, optionally
 * in one stage. Row Level Security already limits results to the user's
 * workspaces; the workspace filter picks the one they are working in.
 */
export async function listDeals(workspaceId: string, filters: Pick<DealFilters, "stage" | "page">) {
  const supabase = await createClient();
  const from = (filters.page - 1) * DEALS_PAGE_SIZE;
  let query = supabase
    .from("deals")
    .select(COLUMNS, { count: "exact" })
    .eq("workspace_id", workspaceId)
    .order("updated_at", { ascending: false })
    .range(from, from + DEALS_PAGE_SIZE - 1);
  if (filters.stage) query = query.eq("stage", filters.stage);

  const { data, error, count } = await query;
  if (error) throw new Error("Could not load deals");
  return { deals: z.array(dealRow).parse(data ?? []), total: count ?? 0 };
}

/** Deals for the board: every open deal, plus the most recent won and lost ones. */
export async function listBoardDeals(workspaceId: string) {
  const supabase = await createClient();
  const base = () => supabase.from("deals").select(COLUMNS).eq("workspace_id", workspaceId);
  const [open, won, lost] = await Promise.all([
    base().in("stage", [...OPEN_STAGES]).order("updated_at", { ascending: false }).limit(BOARD_OPEN_LIMIT),
    base().eq("stage", "won").order("closed_at", { ascending: false }).limit(BOARD_CLOSED_LIMIT),
    base().eq("stage", "lost").order("closed_at", { ascending: false }).limit(BOARD_CLOSED_LIMIT),
  ]);
  if (open.error || won.error || lost.error) throw new Error("Could not load deals");
  return z.array(dealRow).parse([...(open.data ?? []), ...(won.data ?? []), ...(lost.data ?? [])]);
}

/** One deal in the workspace, or null if it doesn't exist there. */
export async function getDeal(workspaceId: string, dealId: string): Promise<Deal | null> {
  if (!z.uuid().safeParse(dealId).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .select(COLUMNS)
    .eq("workspace_id", workspaceId)
    .eq("id", dealId)
    .maybeSingle();
  if (error) throw new Error("Could not load deal");
  return data ? dealRow.parse(data) : null;
}

/** A contact's deals, open ones first. */
export async function listContactDeals(workspaceId: string, contactId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("deals")
    .select(COLUMNS)
    .eq("workspace_id", workspaceId)
    .eq("contact_id", contactId)
    .order("closed_at", { ascending: false, nullsFirst: true })
    .order("updated_at", { ascending: false })
    .limit(100);
  if (error) throw new Error("Could not load deals");
  return z.array(dealRow).parse(data ?? []);
}

const totalRow = z.object({
  stage: z.enum(STAGES),
  currency: z.string(),
  deal_count: z.number(),
  total_value: z.string(),
});

export type StageTotal = { count: number; values: { currency: string; amount: string }[] };

/**
 * Number of deals and their total value per stage, added up exactly by the
 * database (deal_stage_totals). Amounts in different currencies are kept apart.
 */
export async function getStageTotals(workspaceId: string): Promise<Record<Stage, StageTotal>> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("deal_stage_totals", { target_workspace_id: workspaceId });
  if (error) throw new Error("Could not load pipeline totals");

  const totals = Object.fromEntries(STAGES.map((s): [Stage, StageTotal] => [s, { count: 0, values: [] }])) as Record<Stage, StageTotal>;
  for (const row of z.array(totalRow).parse(data ?? [])) {
    totals[row.stage].count += row.deal_count;
    totals[row.stage].values.push({ currency: row.currency, amount: row.total_value });
  }
  return totals;
}

/** Open deals: the open stages' totals, one amount per currency (from the database's sums). */
export async function getOpenPipelineTotal(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("deal_open_pipeline_total", { target_workspace_id: workspaceId });
  if (error) throw new Error("Could not load pipeline totals");
  return z
    .array(z.object({ currency: z.string(), deal_count: z.number(), total_value: z.string() }))
    .parse(data ?? []);
}

/** Contacts to choose from when adding a deal, by name (most workspaces have far fewer than the limit). */
/** How many open deals are past the day they should have closed. */
export async function countLateDeals(workspaceId: string, today: string) {
  const supabase = await createClient();
  const { count, error } = await supabase
    .from("deals")
    .select("id", { count: "exact", head: true })
    .eq("workspace_id", workspaceId)
    .in("stage", [...OPEN_STAGES])
    .lt("expected_close_date", today);
  if (error) throw new Error("Could not load deals");
  return count ?? 0;
}

export const CONTACT_OPTIONS_LIMIT = 1000;

export async function listContactOptions(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("contacts")
    .select("id, full_name, company_name")
    .eq("workspace_id", workspaceId)
    .order("full_name")
    .limit(CONTACT_OPTIONS_LIMIT);
  if (error) throw new Error("Could not load contacts");
  return (data ?? []).map((c) => ({ id: c.id, name: c.full_name, company: c.company_name }));
}

/** The clients added last, newest first, to offer before the full list. */
export async function listRecentContactIds(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase.from("contacts").select("id").eq("workspace_id", workspaceId).order("created_at", { ascending: false }).limit(5);
  if (error) throw new Error("Could not load contacts");
  return data.map((c) => c.id);
}
