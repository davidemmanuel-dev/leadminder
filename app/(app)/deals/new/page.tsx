import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { Suspense } from "react";
import { DealForm } from "@/components/deals/deal-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { listTeammates } from "@/lib/contacts/queries";
import { createDeal } from "@/lib/deals/actions";
import { CONTACT_OPTIONS_LIMIT, listContactOptions } from "@/lib/deals/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add deal" };

export default function NewDealPage({ searchParams }: PageProps<"/deals/new">) {
  return (
    <div className="max-w-2xl space-y-6">
      <div>
        <Link href="/deals" className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft aria-hidden="true" className="size-4" />
          Deals
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Add deal</h1>
      </div>
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <NewDealForm searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function NewDealForm({ searchParams }: Pick<PageProps<"/deals/new">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/deals/new");
  const [contacts, teammates, { contact }] = await Promise.all([
    listContactOptions(membership.workspace.id),
    listTeammates(membership.workspace.id),
    searchParams,
  ]);

  if (contacts.length === 0) {
    return (
      <section className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
        <h2 className="text-lg font-semibold">Add a contact first</h2>
        <p className="mx-auto mt-2 max-w-prose text-slate-400">Every deal is with someone. Add the person you&apos;re talking to, then add the deal.</p>
        <Link href="/contacts/new" className="mt-4 inline-block rounded-lg bg-violet-600 px-4 py-2.5 font-semibold text-white hover:bg-violet-500">
          Add contact
        </Link>
      </section>
    );
  }

  // Preselect the contact when coming from their page; ignore anything that isn't one of ours.
  const preset = typeof contact === "string" && contacts.some((c) => c.id === contact) ? contact : "";
  const backHref = preset ? `/contacts/${preset}` : "/deals";

  return (
    <>
      {contacts.length >= CONTACT_OPTIONS_LIMIT && (
        <p className="text-sm text-slate-400">
          Only the first {CONTACT_OPTIONS_LIMIT} contacts by name are listed. To add a deal for someone else, open their contact page and choose “Add deal”.
        </p>
      )}
      <DealForm
        action={createDeal}
        contacts={contacts}
        teammates={teammates}
        currency={membership.workspace.currency}
        defaults={{ contactId: preset, stage: "new", ownerId: user.id }}
        submitLabel="Save deal"
        cancelHref={backHref}
      />
    </>
  );
}
