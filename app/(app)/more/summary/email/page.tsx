import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { EmailFrame } from "@/components/summary/email-frame";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { tomorrowsEmail } from "@/lib/summary/tomorrow";
import { requireWorkspace } from "@/lib/workspace/current";
import { clockLabel } from "@/supabase/functions/_shared/due";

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
          <main id="content" className={PAGE}>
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
  const { subject, html, sendAt } = await tomorrowsEmail(membership.workspace, user);
  return (
    <>
      <TopBar current="/more" business={membership.workspace.name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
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
