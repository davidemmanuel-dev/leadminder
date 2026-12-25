import "server-only";
import { z } from "zod";
import type { Period } from "@/lib/reports/periods";
import { createClient } from "@/lib/supabase/server";

const person = z.object({
  user_id: z.string(),
  name: z.string(),
  role: z.string(),
  new_clients: z.coerce.number(),
  won_count: z.coerce.number(),
  lost_count: z.coerce.number(),
  won: z.array(z.object({ currency: z.string(), total: z.string() })),
  follow_ups_done: z.coerce.number(),
});
const results = z.object({ starts: z.string(), ends: z.string(), people: z.array(person) });

export type TeamPerson = z.infer<typeof person>;

/** Each person's work over a period, best first, worked out by the database (members only). */
export async function getTeamResults(workspaceId: string, period: Period) {
  const supabase = await createClient();
  const { data, error } = await supabase.rpc("team_results", { target_workspace_id: workspaceId, period });
  if (error) throw new Error("Could not load the team results.");
  return results.parse(data);
}
