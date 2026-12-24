import { TitleTip } from "@/components/ui/title-tip";
import { TIPS } from "@/lib/help/tips";
import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { SummaryForm } from "@/components/summary/summary-form";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { tomorrowsEmail } from "@/lib/summary/tomorrow";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Morning summary" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";
const INTRO = (
  <>
    <BackLink href="/more">Settings</BackLink>
    <TitleTip title="Morning summary" tip={TIPS.summary} />
    <p className="look-body text-ink-2">An email each morning with who to contact today and who is late. Only you get yours. Teammates set their own.</p>
  </>
);

export default function SummaryPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            {INTRO}
            <div className="pt-4">
              <ListSkeleton label="Loading your setting" />
            </div>
          </main>
        </>
      }
    >
      <Setting />
    </Suspense>
  );
}

async function Setting() {
  const { user, membership } = await requireWorkspace("/more/summary");
  const { subject, names, enabled, sendAt } = await tomorrowsEmail(membership.workspace, user);
  return (
    <>
      <TopBar current="/more" business={membership.workspace.name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        {INTRO}
        <SummaryForm key={membership.workspace.id} initial={{ enabled, sendAt }} email={user.email} preview={{ subject, names }} />
      </main>
    </>
  );
}
