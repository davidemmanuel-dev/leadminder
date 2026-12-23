import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { ContactLinks } from "@/components/contacts/contact-links";
import { StageBadge } from "@/components/deals/stage-badge";
import { DoneNotice } from "@/components/follow-ups/done-notice";
import { FollowUpRow } from "@/components/follow-ups/follow-up-row";
import { LifecycleBadge } from "@/components/contacts/lifecycle-badge";
import { ActionButton } from "@/components/ui/action-button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { deleteContact } from "@/lib/contacts/actions";
import { getContact, listTeammates } from "@/lib/contacts/queries";
import { listContactDeals } from "@/lib/deals/queries";
import { listContactFollowUps } from "@/lib/follow-ups/queries";
import { nowIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Client" };

export default function ContactPage({ params, searchParams }: PageProps<"/contacts/[id]">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/contacts" className="text-sm text-muted hover:text-ink">
        ← Clients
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

  const { saved, done, next } = await searchParams;
  const now = nowIn(membership.workspace.timezone);
  const [teammates, deals, followUps] = await Promise.all([
    listTeammates(membership.workspace.id),
    listContactDeals(membership.workspace.id, contact.id),
    listContactFollowUps(membership.workspace.id, contact.id),
  ]);
  const owner = teammates.find((t) => t.id === contact.owner_id);
  const day = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: membership.workspace.timezone });
  const added = day.format(new Date(contact.created_at));

  return (
    <div className="space-y-6">
      {saved === "created" && <FormAlert tone="success">Client added.</FormAlert>}
      {saved === "updated" && <FormAlert tone="success">Changes saved.</FormAlert>}

      {saved === "no-follow-up" && <FormAlert tone="error">Client added, but the follow-up wasn&apos;t saved. Please add it below.</FormAlert>}
      {saved === "follow-up" && <FormAlert tone="success">Follow-up saved.</FormAlert>}
      {saved === "follow-up-deleted" && <FormAlert tone="success">Follow-up deleted.</FormAlert>}
      <DoneNotice workspaceId={membership.workspace.id} doneId={done} nextId={next} now={now} from={`/contacts/${contact.id}`} />

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold">{contact.full_name}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <LifecycleBadge lifecycle={contact.lifecycle} />
            {contact.company_name && <span>{contact.company_name}</span>}
          </div>
        </div>
        <Link
          href={`/contacts/${contact.id}/edit`}
          className="rounded-lg border border-line-strong px-4 py-2 font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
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

      <section aria-labelledby="follow-ups-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="follow-ups-heading" className="text-xl font-semibold">
            Next follow-up
          </h2>
          <Link
            href={`/follow-ups/new?contact=${contact.id}`}
            className="rounded-lg border border-line-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
          >
            Add follow-up
          </Link>
        </div>
        {followUps.open.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">Nothing planned with {contact.full_name}.</p>
        ) : (
          <ul className="space-y-3">
            {followUps.open.map((f) => (
              <FollowUpRow
                key={f.id}
                followUp={f}
                now={now}
                currency={membership.workspace.currency}
                from={`/contacts/${contact.id}`}
                assignee={teammates.length > 1 ? (teammates.find((t) => t.id === f.assignee_id)?.name ?? "anyone") : undefined}
                hideName
              />
            ))}
          </ul>
        )}
      </section>

      {followUps.done.length > 0 && (
        <section aria-labelledby="history-heading">
          <h2 id="history-heading" className="mb-3 text-xl font-semibold">
            What has happened
          </h2>
          <ul className="divide-y divide-line border-y border-line">
            {followUps.done.map((f) => (
              <li key={f.id} className="py-3">
                <p className="whitespace-pre-wrap break-words">{f.outcome ?? f.title}</p>
                <p className="text-sm text-muted">
                  {f.outcome && `${f.title}, `}
                  {f.completed_at && day.format(new Date(f.completed_at))}
                </p>
              </li>
            ))}
          </ul>
        </section>
      )}

      <dl className="grid gap-4 rounded-xl border border-line p-5 sm:grid-cols-2">
        <Detail label="Phone" value={contact.phone} />
        <Detail label="Email" value={contact.email} />
        <Detail label="Source" value={contact.source} />
        <Detail label="Owner" value={owner?.name ?? null} />
        <Detail label="Added" value={added} />
        <div className="sm:col-span-2">
          <dt className="text-sm text-muted">Notes</dt>
          <dd className="mt-1 whitespace-pre-wrap break-words text-ink">{contact.notes || "—"}</dd>
        </div>
      </dl>

      <section aria-labelledby="deals-heading" className="space-y-3">
        <div className="flex items-center justify-between gap-4">
          <h2 id="deals-heading" className="text-xl font-semibold">
            Deals
          </h2>
          <Link
            href={`/deals/new?contact=${contact.id}`}
            className="rounded-lg border border-line-strong px-3 py-1.5 text-sm font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
          >
            Add deal
          </Link>
        </div>
        {deals.length === 0 ? (
          <p className="rounded-xl border border-dashed border-line-strong p-4 text-sm text-muted">
            No deals with {contact.full_name} yet.
          </p>
        ) : (
          <ul className="divide-y divide-line rounded-xl border border-line">
            {deals.map((deal) => (
              <li key={deal.id} className="flex flex-wrap items-center justify-between gap-2 p-4">
                <div className="flex min-w-0 flex-wrap items-center gap-2">
                  <Link href={`/deals/${deal.id}`} className="break-words font-medium text-ink hover:text-accent hover:underline">
                    {deal.title}
                  </Link>
                  <StageBadge stage={deal.stage} />
                </div>
                <span className="text-ink">{deal.value ? formatMoney(deal.value, deal.currency) : "—"}</span>
              </li>
            ))}
          </ul>
        )}
      </section>

      <section aria-labelledby="danger-heading" className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="danger-heading" className="font-semibold">
            Delete client
          </h2>
          <p className="text-sm text-muted">
            This can&apos;t be undone{deals.length > 0 && <> and also deletes their {deals.length === 1 ? "deal" : `${deals.length} deals`}</>}, along with their follow-ups. Mark
            them inactive instead to keep their history.
          </p>
        </div>
        <ActionButton
          action={deleteContact}
          fields={{ contactId: contact.id }}
          pendingLabel="Deleting…"
          confirmMessage={
            deals.length > 0
              ? `Delete ${contact.full_name} and their ${deals.length === 1 ? "deal" : `${deals.length} deals`}? This can't be undone.`
              : `Delete ${contact.full_name}? This can't be undone.`
          }
          tone="danger"
        >
          Delete client
        </ActionButton>
      </section>
    </div>
  );
}

function Detail({ label, value }: { label: string; value: string | null }) {
  return (
    <div className="min-w-0">
      <dt className="text-sm text-muted">{label}</dt>
      <dd className="mt-1 break-words text-ink">{value || "—"}</dd>
    </div>
  );
}
