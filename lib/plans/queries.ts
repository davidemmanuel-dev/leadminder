import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import { isTier, type Tier } from "@/supabase/functions/_shared/billing";

const planRow = z.object({
  tier: z.enum(["free", "pro", "max"]),
  paid: z.boolean(),
  paid_until: z.string().nullable(),
  cancelled: z.boolean(),
  billing_period: z.enum(["month", "year"]).nullable(),
  gift: z.boolean(),
  clients: z.number(),
  client_limit: z.number().nullable(),
  people: z.number(),
  member_limit: z.number(),
});

export type Plan = z.infer<typeof planRow>;

/** The business's plan and how much of it is used (members only, checked by the database). */
export async function getPlan(workspaceId: string): Promise<Plan> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("workspace_plan", { target_workspace_id: workspaceId }).single();
  if (error) throw new Error("Could not load the plan.");
  return planRow.parse(data);
}

/** Whether Paystack will charge this business again by itself. */
export async function getPlanRenews(workspaceId: string): Promise<boolean> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("plan_renews", { target_workspace_id: workspaceId });
  if (error) throw new Error("Could not load the plan.");
  return data === true;
}

/** How many more clients fit, or null when there is no limit. */
export function clientRoom(plan: Plan) {
  return plan.client_limit === null ? null : Math.max(0, plan.client_limit - plan.clients);
}

/** The plan the business is on right now (members can read it), without the counting. */
export async function getTier(workspaceId: string): Promise<Tier> {
  const supabase = await createClient();
  const { data } = await supabase.from("workspace_billing").select("plan, paid_until").eq("workspace_id", workspaceId).maybeSingle();
  return data?.paid_until && new Date(data.paid_until) > new Date() && isTier(data.plan) ? data.plan : "free";
}
