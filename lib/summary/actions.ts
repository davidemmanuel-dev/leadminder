"use server";

import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { FunctionsHttpError } from "@supabase/supabase-js";
import { z } from "zod";
import type { FormState } from "@/lib/auth/form-state";
import { nowIn } from "@/lib/format/date";
import { createClient } from "@/lib/supabase/server";
import { requireWorkspace } from "@/lib/workspace/current";
import { clockLabel } from "@/supabase/functions/_shared/due";
import { SEND_TIMES } from "@/supabase/functions/_shared/summary-email";

const settingSchema = z.object({ enabled: z.boolean(), sendAt: z.enum(SEND_TIMES.map((t) => t.value)) });

/** Saves someone's own setting for the workspace they are in, and says when the next email comes. */
export async function saveSummarySetting(input: { enabled: boolean; sendAt: string }): Promise<FormState> {
  const parsed = settingSchema.safeParse(input);
  if (!parsed.success) return { status: "error", message: "Choose a time from the list." };
  const { enabled, sendAt } = parsed.data;
  const { user, membership } = await requireWorkspace("/more/summary");
  const { id: workspaceId, timezone } = membership.workspace;
  if (enabled && !hasFeature(await getTier(workspaceId), "summary")) return { status: "error", message: "The morning email is on Pro and Max. See the Plan page." };
  const supabase = await createClient();

  // Update first, then add: the database lets people change only these two columns.
  const { data, error } = await supabase
    .from("morning_summaries")
    .update({ enabled, send_at: sendAt })
    .eq("workspace_id", workspaceId)
    .eq("user_id", user.id)
    .select("last_sent_on");
  let failed = error;
  let lastSentOn = data?.[0]?.last_sent_on ?? null;
  if (!error && data.length === 0) {
    const added = await supabase.from("morning_summaries").insert({ workspace_id: workspaceId, enabled, send_at: sendAt }).select("last_sent_on").single();
    failed = added.error;
    lastSentOn = added.data?.last_sent_on ?? null;
  }
  if (failed) return { status: "error", message: "We couldn't save that. Check your connection and try again." };

  if (!enabled) return { status: "success", message: "Saved. Morning summary is off." };
  const day = lastSentOn === nowIn(timezone).today ? "tomorrow" : "today";
  return { status: "success", message: `Saved. Your next summary comes at ${clockLabel(sendAt)} ${day}.` };
}

/** Emails the person their summary as it is right now. */
export async function sendTestSummary(): Promise<FormState> {
  const { user, membership } = await requireWorkspace("/more/summary");
  if (!hasFeature(await getTier(membership.workspace.id), "summary")) return { status: "error", message: "The morning email is on Pro and Max. See the Plan page." };
  const supabase = await createClient();
  const { error } = await supabase.functions.invoke("morning-summary", { body: { workspaceId: membership.workspace.id } });
  if (!error) return { status: "success", message: `Test summary sent to ${user.email}.` };
  const status = error instanceof FunctionsHttpError ? (error.context as Response).status : 0;
  if (status === 429) return { status: "error", message: "We just sent one. Wait a minute, then try again." };
  if (status === 404) return { status: "error", message: "Emails aren't switched on for LeadMinder yet, so we couldn't send a test." };
  return { status: "error", message: "We couldn't send the test. Please try again in a few minutes." };
}
