import "server-only";
import { z } from "zod";
import { todayIn } from "@/lib/format/date";
import { createClient } from "@/lib/supabase/server";
import { LIFECYCLES } from "@/lib/validation/contact";

/** Today shows at most this many waiting, and this many still to come. */
export const DUE_LIMIT = 50;
export const UPCOMING_LIMIT = 20;

const followUpRow = z.object({
  id: z.string(),
  title: z.string(),
  notes: z.string().nullable(),
  due_on: z.string(),
  // Postgres sends 09:00:00; the app works in hours and minutes.
  due_time: z.string().transform((t) => t.slice(0, 5)).nullable(),
  repeat_every: z.string().nullable(),
  assignee_id: z.string().nullable(),
  done: z.boolean(),
  outcome: z.string().nullable(),
  completed_at: z.string().nullable(),
  contact: z.object({
    id: z.string(),
    full_name: z.string(),
    phone: z.string().nullable(),
    email: z.string().nullable(),
    notes: z.string().nullable(),
    lifecycle: z.enum(LIFECYCLES),
  }),
  deal: z.object({ id: z.string(), title: z.string() }).nullable(),
});

export type FollowUp = z.infer<typeof followUpRow>;

const COLUMNS =
  "id, title, notes, due_on, due_time, repeat_every, assignee_id, done, outcome, completed_at, " +
  "contact:contacts!inner(id, full_name, phone, email, notes, lifecycle), deal:deals(id, title)";

/**
 * Open follow-ups: those due up to today (late ones first) and the next ones
 * after that. With `forUserId`, only that person's and unassigned ones.
 */
export async function listOpenFollowUps(workspaceId: string, today: string, forUserId?: string) {
  const supabase = await createClient();
  const open = () => {
    const query = supabase
      .from("follow_ups")
      .select(COLUMNS, { count: "exact" })
      .eq("workspace_id", workspaceId)
      .eq("done", false)
      .order("due_on")
      .order("due_time", { nullsFirst: false })
      .order("created_at");
    return forUserId ? query.or(`assignee_id.eq.${z.uuid().parse(forUserId)},assignee_id.is.null`) : query;
  };
  const [due, upcoming] = await Promise.all([
    open().lte("due_on", today).limit(DUE_LIMIT),
    open().gt("due_on", today).limit(UPCOMING_LIMIT),
  ]);
  if (due.error || upcoming.error) throw new Error("Could not load follow-ups");
  return {
    due: z.array(followUpRow).parse(due.data ?? []),
    dueTotal: due.count ?? 0,
    upcoming: z.array(followUpRow).parse(upcoming.data ?? []),
    upcomingTotal: upcoming.count ?? 0,
  };
}

/** How many were finished today, by one person or by everyone. */
export async function countDoneToday(workspaceId: string, timezone: string, userId?: string) {
  const supabase = await createClient();
  const query = supabase
    .from("follow_ups")
    .select("completed_at")
    .eq("workspace_id", workspaceId)
    .eq("done", true)
    .gte("completed_at", new Date(Date.now() - 86_400_000).toISOString());
  const { data, error } = await (userId ? query.eq("completed_by", userId) : query);
  if (error) throw new Error("Could not count finished follow-ups");
  const today = todayIn(timezone);
  return data.filter((row) => row.completed_at && todayIn(timezone, new Date(row.completed_at)) === today).length;
}

/** A contact's open follow-ups, soonest first, and their latest finished ones. */
export async function listContactFollowUps(workspaceId: string, contactId: string) {
  const supabase = await createClient();
  const base = (done: boolean) =>
    supabase.from("follow_ups").select(COLUMNS).eq("workspace_id", workspaceId).eq("contact_id", contactId).eq("done", done);
  const [open, done] = await Promise.all([
    base(false).order("due_on").order("due_time", { nullsFirst: false }).limit(50),
    base(true).order("completed_at", { ascending: false }).limit(10),
  ]);
  if (open.error || done.error) throw new Error("Could not load follow-ups");
  return { open: z.array(followUpRow).parse(open.data ?? []), done: z.array(followUpRow).parse(done.data ?? []) };
}

export type NextFollowUp = { title: string; due_on: string; due_time: string | null };

/** The soonest open follow-up of each of these contacts, by contact id. */
export async function listNextFollowUps(workspaceId: string, contactIds: string[]) {
  const next = new Map<string, NextFollowUp>();
  if (contactIds.length === 0) return next;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follow_ups")
    .select("contact_id, title, due_on, due_time")
    .eq("workspace_id", workspaceId)
    .eq("done", false)
    .in("contact_id", contactIds)
    .order("due_on")
    .order("due_time", { nullsFirst: false });
  if (error) throw new Error("Could not load follow-ups");
  for (const row of data) {
    if (!next.has(row.contact_id)) next.set(row.contact_id, { title: row.title, due_on: row.due_on, due_time: row.due_time?.slice(0, 5) ?? null });
  }
  return next;
}

/** One follow-up in the workspace, or null if it doesn't exist there. */
export async function getFollowUp(workspaceId: string, id: string): Promise<FollowUp | null> {
  if (!z.uuid().safeParse(id).success) return null;
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("follow_ups")
    .select(COLUMNS)
    .eq("workspace_id", workspaceId)
    .eq("id", id)
    .maybeSingle();
  if (error) throw new Error("Could not load follow-up");
  return data ? followUpRow.parse(data) : null;
}
