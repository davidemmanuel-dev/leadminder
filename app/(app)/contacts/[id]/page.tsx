import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactLinks } from "@/components/contacts/contact-links";
import { LifecycleBadge } from "@/components/contacts/lifecycle-badge";
import { ActionButton } from "@/components/ui/action-button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { deleteContact } from "@/lib/contacts/actions";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Contact" };

export default function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/contacts" className="text-sm text-slate-400 hover:text-white">
        ← Contacts
      </Link>
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <ContactDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function ContactDetails({ params, searchParams }: Pick<PageProps<"/contacts/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/contacts/${id}`);
  const contact = await getContact(membership.workspace.id, id);
  if (!contact) notFound();

  const { saved } = await searchParams;
  const teammates = await listTeammates(membership.workspace.id);
  const owner = teammates.find((t) => t.id === contact.owner_id);
  const added = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: membership.workspace.timezone }).format(
    new Date(contact.created_at),
  );

  return (
    <div className="space-y-6">
      {saved === "created" && <FormAlert tone="success">Contact added.</FormAlert>}
      {saved === "updated" && <FormAlert tone="success">Changes saved.</FormAlert>}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-semibold">{contact.full_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-slate-400">
            <LifecycleBadge lifecycle={contact.lifecycle} />
            {contact.company_name && <span>{contact.company_name}</span>}
          </div>
        </div>
        <Link
          href={`/contacts/${contact.id}/edit`}
          className="rounded-lg border border-slate-700 px-4 py-2 font-medium text-slate-200 hover:bg-slate-900 focus-visible:outline-2 focus-visible:outline-violet-400"
        >
          Edit
        </Link>
      </div>

      <ContactLinks
        name={contact.full_name}
        phone={contact.phone}
        email={contact.email}
        currency={membership.workspace.currency}
        size="md"
      />

      <dl className="grid gap-4 rounded-xl border border-slate-800 p-5 sm:grid-cols-2">
        <Detail label="Phone" value={contact.phone} />
        <Detail label="Email" value={contact.email} />
        <Detail label="Source" value={contact.source} />
        <Detail label="Owner" value={owner?.name ?? null} />
        <Detail label="Added" value={added} />
        <div className="sm:col-span-2">
          <dt className="text-sm text-slate-400">Notes</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-slate-100">{contact.notes || "—"}</dd>
        </div>
      </dl>

      <section aria-labelledby="danger-heading" className="flex flex-col gap-3 border-t border-slate-800 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="danger-heading" className="font-semibold">
            Delete contact
          </h2>
          <p className="text-sm text-slate-400">This can&apos;t be undone. Mark them inactive instead to keep their history.</p>
        </div>
        <ActionButton
          action={deleteContact}
          fields={{ contactId: contact.id }}
          pendingLabel="Deleting…"
          confirmMessage={`Delete ${contact.full_name}? This can't be undone.`}
          tone="danger"
        >
          Delete contact
        </ActionButton>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-slate-400">{label}</dt>
      <dd className="mt-1 break-words text-slate-100">{value || "—"}</dd>
    </div>
  );
}
