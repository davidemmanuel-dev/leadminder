import type { Metadata } from "next";
import { Suspense } from "react";
import { EmailFrame } from "@/components/summary/email-frame";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listOpenFollowUps } from "@/lib/follow-ups/queries";
import { todayIn } from "@/lib/format/date";
import { siteOrigin } from "@/lib/site-origin";
import { getSummarySetting } from "@/lib/summary/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { addDays, clockLabel, dueState } from "@/supabase/functions/_shared/due";
import { summaryEmail } from "@/supabase/functions/_shared/summary-email";

export const metadata: Metadata = { title: "Tomorrow's email" };

export default function SummaryEmailPage() {
  return (
    <div className="flex animate-slide-in flex-col gap-3">
      <div className="flex items-center justify-between">
        <BackLink href="/more/summary">Back</BackLink>
        <h1 className="small text-ink-3">Preview of the email</h1>
      </div>
      <Suspense fallback={<ListSkeleton label="Loading the email" />}>
        <Email />
      </Suspense>
    </div>
  );
}

/** Tomorrow's email if nothing changes before then. */
async function Email() {
  const { user, membership } = await requireWorkspace("/more/summary/email");
  const { id, timezone } = membership.workspace;
  const { sendAt } = await getSummarySetting(id, user.id);
  const now = { today: addDays(todayIn(timezone), 1), time: sendAt };
  const { due, dueTotal } = await listOpenFollowUps(id, now.today, user.id);
  const { subject, html } = summaryEmail(
    {
      fullName: user.fullName,
      ...now,
      total: dueTotal,
      late: due.filter((f) => dueState(f, now) === "late").length,
      items: due.map((f) => ({ name: f.contact.full_name, title: f.title, due_on: f.due_on, due_time: f.due_time })),
    },
    `${await siteOrigin()}/today`,
  );
  return (
    <>
      <div className="card">
        <p className="small num text-ink-2 wrap-anywhere">
          From <strong className="text-ink">LeadMinder</strong> · to {user.email} · {clockLabel(sendAt)}
        </p>
        <p className="num mt-1 text-lg font-extrabold">{subject}</p>
      </div>
      <EmailFrame html={html} title="Tomorrow's morning summary" />
    </>
  );
}
