import type { Metadata } from "next";
import { Suspense } from "react";
import { SummaryForm } from "@/components/summary/summary-form";
import { BackLink } from "@/components/ui/back-link";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { getSummarySetting } from "@/lib/summary/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Morning summary" };

export default function SummaryPage() {
  return (
    <div className="flex animate-slide-in flex-col gap-4">
      <BackLink href="/more">More</BackLink>
      <h1 className="title-sub">Morning summary</h1>
      <p className="-mt-2 text-[15px] text-ink-2">
        An email each morning with who to contact today and who is late. Only you get yours. Teammates set their own.
      </p>
      <Suspense fallback={<FormSkeleton fields={2} />}>
        <Setting />
      </Suspense>
    </div>
  );
}

async function Setting() {
  const { user, membership } = await requireWorkspace("/more/summary");
  const setting = await getSummarySetting(membership.workspace.id, user.id);
  return <SummaryForm key={membership.workspace.id} initial={setting} email={user.email} />;
}
