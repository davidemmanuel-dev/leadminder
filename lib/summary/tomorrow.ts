import "server-only";
import { listOpenFollowUps } from "@/lib/follow-ups/queries";
import { todayIn } from "@/lib/format/date";
import { siteOrigin } from "@/lib/site-origin";
import { getSummarySetting } from "@/lib/summary/queries";
import { addDays, dueState } from "@/supabase/functions/_shared/due";
import { summaryEmail } from "@/supabase/functions/_shared/summary-email";

/** Tomorrow's morning email if nothing changes before then. */
export async function tomorrowsEmail(workspace: { id: string; timezone: string }, user: { id: string; fullName: string }) {
  const setting = await getSummarySetting(workspace.id, user.id);
  const now = { today: addDays(todayIn(workspace.timezone), 1), time: setting.sendAt };
  const { due, dueTotal } = await listOpenFollowUps(workspace.id, now.today, user.id);
  const names = [...new Set(due.map((f) => f.contact.full_name))];
  const email = summaryEmail(
    {
      fullName: user.fullName,
      ...now,
      total: dueTotal,
      late: due.filter((f) => dueState(f, now) === "late").length,
      items: due.map((f) => ({ name: f.contact.full_name, title: f.title, due_on: f.due_on, due_time: f.due_time })),
    },
    `${await siteOrigin()}/today`,
  );
  return { ...email, ...setting, names };
}
