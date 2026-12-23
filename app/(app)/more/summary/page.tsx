import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { SummaryForm } from "@/components/summary/summary-form";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { getSummarySetting } from "@/lib/summary/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Morning summary" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";
const INTRO = (
  <>
    <BackLink href="/more">More</BackLink>
    <h1 className="look-title flex min-h-11 items-center">Morning summary</h1>
    <p className="look-body text-ink-2">An email each morning with who to contact today and who is late. Only you get yours. Teammates set their own.</p>
  </>
);

export default function SummaryPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main className={PAGE}>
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
  const setting = await getSummarySetting(membership.workspace.id, user.id);
  return (
    <>
      <TopBar current="/more" business={membership.workspace.name} />
      <main className={`${PAGE} animate-slide-in`}>
        {INTRO}
        <SummaryForm key={membership.workspace.id} initial={setting} email={user.email} />
      </main>
    </>
  );
}
