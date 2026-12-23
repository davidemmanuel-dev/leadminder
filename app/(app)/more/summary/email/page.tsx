import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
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

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";
const TITLE = (
  <>
    <BackLink href="/more/summary">Morning summary</BackLink>
    <h1 className="look-title flex min-h-11 items-center">Tomorrow&apos;s email</h1>
  </>
);

export default function SummaryEmailPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main className={PAGE}>
            {TITLE}
            <ListSkeleton label="Loading the email" />
          </main>
        </>
      }
    >
      <Email />
    </Suspense>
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
      <TopBar current="/more" business={membership.workspace.name} />
      <main className={`${PAGE} animate-slide-in`}>
        {TITLE}
        <p className="look-body text-ink-2">This is what you&apos;ll get if nothing changes before then.</p>
        <div className="pt-5 pb-3">
          <p className="look-name num">{subject}</p>
          <p className="small num font-semibold text-ink-2 wrap-anywhere">
            From LeadMinder · to {user.email} · {clockLabel(sendAt)}
          </p>
        </div>
        <EmailFrame html={html} title="Tomorrow's morning summary" />
      </main>
    </>
  );
}
