import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MoveStageForm } from "@/components/deals/move-stage-form";
import { StageBadge } from "@/components/deals/stage-badge";
import { ActionButton } from "@/components/ui/action-button";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { listTeammates } from "@/lib/contacts/queries";
import { deleteDeal, moveDeal } from "@/lib/deals/actions";
import { getDeal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Deal" };

export default function DealPage({ params, searchParams }: PageProps<"/deals/[id]">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Link href="/deals" className="text-sm text-muted hover:text-ink">
        ← Deals
      </Link>
      <Suspense fallback={<FormSkeleton fields={4} />}>
        <DealDetails params={params} searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DealDetails({ params, searchParams }: Pick<PageProps<"/deals/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/deals/${id}`);
  const deal = await getDeal(membership.workspace.id, id);
  if (!deal) notFound();

  const { saved } = await searchParams;
  const teammates = await listTeammates(membership.workspace.id);
  const owner = teammates.find((t) => t.id === deal.owner_id);
  const timeZone = membership.workspace.timezone;
  const formatDay = (timestamp: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone }).format(new Date(timestamp));

  return (
    <div className="space-y-6">
      {saved === "created" && <FormAlert tone="success">Deal added.</FormAlert>}
      {saved === "updated" && <FormAlert tone="success">Changes saved.</FormAlert>}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="break-words text-3xl font-bold">{deal.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-muted">
            <StageBadge stage={deal.stage} />
            <span>
              with{" "}
              <Link href={`/contacts/${deal.contact.id}`} className="text-accent hover:text-accent hover:underline">
                {deal.contact.full_name}
              </Link>
            </span>
          </div>
        </div>
        <Link
          href={`/follow-ups/new?contact=${deal.contact.id}&deal=${deal.id}`}
          className="ml-auto rounded-lg border border-line-strong px-4 py-2 font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          Add follow-up
        </Link>
        <Link
          href={`/deals/${deal.id}/edit`}
          className="rounded-lg border border-line-strong px-4 py-2 font-medium text-ink hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          Edit
        </Link>
      </div>

      <p className="text-3xl font-bold">{deal.value ? formatMoney(deal.value, deal.currency) : <span className="text-muted">No value yet</span>}</p>

      <section aria-labelledby="stage-heading" className="rounded-xl border border-line p-5">
        <h2 id="stage-heading" className="mb-3 font-semibold">
          Move to another stage
        </h2>
        <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} size="full" />
        {deal.stage === "won" && (
          <p className="mt-3 text-sm text-muted">A won deal makes them a customer.</p>
        )}
      </section>

      <dl className="grid gap-4 rounded-xl border border-line p-5 sm:grid-cols-2">
        <Detail label="Service" value={deal.service} />
        <Detail label="Owner" value={owner?.name ?? null} />
        <Detail label="Expected close" value={deal.expected_close_date && formatDateOnly(deal.expected_close_date)} />
        <Detail label="In this stage since" value={formatDay(deal.stage_changed_at)} />
        {deal.closed_at && <Detail label={deal.stage === "won" ? "Won on" : "Lost on"} value={formatDay(deal.closed_at)} />}
        <Detail label="Added" value={formatDay(deal.created_at)} />
        {deal.stage === "lost" && (
          <div className="sm:col-span-2">
            <dt className="text-sm text-muted">Why it was lost</dt>
            <dd className="mt-1 whitespace-pre-wrap break-words text-ink">{deal.lost_reason || "—"}</dd>
          </div>
        )}
      </dl>

      <section aria-labelledby="danger-heading" className="flex flex-col gap-3 border-t border-line pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="danger-heading" className="font-semibold">
            Delete deal
          </h2>
          <p className="text-sm text-muted">This can&apos;t be undone. Mark it lost instead to keep a record.</p>
        </div>
        <ActionButton
          action={deleteDeal}
          fields={{ dealId: deal.id }}
          pendingLabel="Deleting…"
          confirmMessage={`Delete the deal “${deal.title}”? This can't be undone.`}
          tone="danger"
        >
          Delete deal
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
