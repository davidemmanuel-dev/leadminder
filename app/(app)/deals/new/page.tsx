import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealForm } from "@/components/deals/deal-form";
import { MomentPhoto } from "@/components/follow-ups/moment-photo";
import { Page } from "@/components/look/page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { listTeammates } from "@/lib/contacts/queries";
import { createDeal } from "@/lib/deals/actions";
import { CONTACT_OPTIONS_LIMIT, listContactOptions, listRecentContactIds } from "@/lib/deals/queries";
import { todayIn } from "@/lib/format/date";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add deal" };

const PAGE = { current: "/deals", back: { href: "/deals", label: "Deals" }, title: "Add deal" };

export default function NewDealPage({ searchParams }: PageProps<"/deals/new">) {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={5} />
        </Page>
      }
    >
      <NewDealForm searchParams={searchParams} />
    </Suspense>
  );
}

async function NewDealForm({ searchParams }: Pick<PageProps<"/deals/new">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/deals/new");
  const [contacts, recentIds, teammates, { contact }] = await Promise.all([
    listContactOptions(membership.workspace.id),
    listRecentContactIds(membership.workspace.id),
    listTeammates(membership.workspace.id),
    searchParams,
  ]);

  if (contacts.length === 0) {
    return (
      <Page {...PAGE} business={membership.workspace.name}>
        <section className="mx-auto flex max-w-[390px] animate-fade flex-col items-center gap-3.5 pt-2 text-center">
          <MomentPhoto />
          <h2 className="look-headline">Add a client first</h2>
          <p className="look-body max-w-[300px] text-ink-2">Every deal is with someone. Add the person you&apos;re talking to, then add the deal.</p>
          <Link href="/contacts/new" className="pill pill-main pill-big mt-1.5 w-full">
            Add client
          </Link>
        </section>
      </Page>
    );
  }

  // Preselect the contact when coming from their page; ignore anything that isn't one of ours.
  const preset = typeof contact === "string" && contacts.some((c) => c.id === contact) ? contact : "";
  const backHref = preset ? `/contacts/${preset}` : "/deals";

  return (
    <Page {...PAGE} business={membership.workspace.name}>
      {contacts.length >= CONTACT_OPTIONS_LIMIT && (
        <p className="look-body mb-4 text-ink-2">
          Only the first {CONTACT_OPTIONS_LIMIT} clients by name are listed. To add a deal for someone else, open their page and choose “Add deal”.
        </p>
      )}
      <DealForm
        action={createDeal}
        contacts={contacts}
        recentIds={recentIds}
        teammates={teammates}
        currency={membership.workspace.currency}
        today={todayIn(membership.workspace.timezone)}
        defaults={{ contactId: preset, stage: "new", ownerId: user.id }}
        submitLabel="Save deal"
        cancelHref={backHref}
      />
    </Page>
  );
}
