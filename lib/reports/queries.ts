import "server-only";
import { z } from "zod";
import { createClient } from "@/lib/supabase/server";
import type { Period } from "@/lib/reports/periods";

const money = z.array(z.object({ currency: z.string(), total: z.string() }));
const reportRow = z.object({
  starts: z.string(),
  ends: z.string(),
  won: money,
  won_before: money,
  won_count: z.coerce.number(),
  lost_count: z.coerce.number(),
  new_clients: z.coerce.number(),
  new_clients_before: z.coerce.number(),
  clients_by_month: z.array(z.object({ month: z.string(), count: z.coerce.number() })),
  sources: z.array(z.object({ source: z.string(), count: z.coerce.number() })),
  follow_ups_done: z.coerce.number(),
  follow_ups_late: z.coerce.number(),
});

export type Report = z.infer<typeof reportRow>;

/** Every number on the Reports page, worked out by the database (members only). */
export async function getReport(workspaceId: string, period: Period): Promise<Report> {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("workspace_report", { target_workspace_id: workspaceId, period });
  if (error) throw new Error("Could not load the report.");
  return reportRow.parse(data);
}
