import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";

const planRow = z.object({
  paid: z.boolean(),
  paid_until: z.string().nullable(),
  cancelled: z.boolean(),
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

/** How many more clients fit, or null when there is no limit. */
export function clientRoom(plan: Plan) {
  return plan.client_limit === null ? null : Math.max(0, plan.client_limit - plan.clients);
}
