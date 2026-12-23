import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MoveStageForm } from "@/components/deals/move-stage-form";
import { StageBadge } from "@/components/deals/stage-badge";
import { ActionButton } from "@/components/ui/action-button";
import { BackLink } from "@/components/ui/back-link";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { listTeammates } from "@/lib/contacts/queries";
import { deleteDeal, moveDeal } from "@/lib/deals/actions";
import { getDeal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Deal" };

export default function DealPage({ params, searchParams }: PageProps<"/deals/[id]">) {
  return (
    <div className="flex animate-slide-in flex-col gap-4">
      <BackLink href="/deals">Deals</BackLink>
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
      {saved === "created" && <ArrivalToast params={["saved"]} text="Deal added." />}
      {saved === "updated" && <ArrivalToast params={["saved"]} text="Changes saved." />}

      <div className="flex flex-wrap items-start justify-between gap-4">
        <div className="min-w-0">
          <h1 className="wrap-anywhere title">{deal.title}</h1>
          <div className="mt-2 flex flex-wrap items-center gap-2 text-sm text-ink-2">
            <StageBadge stage={deal.stage} />
            <span>
              with{" "}
              <Link href={`/contacts/${deal.contact.id}`} className="text-accent-500 hover:text-accent-500 hover:underline">
                {deal.contact.full_name}
              </Link>
            </span>
          </div>
        </div>
        <Link
          href={`/follow-ups/new?contact=${deal.contact.id}&deal=${deal.id}`}
          className="btn btn-plain"
        >
          Add follow-up
        </Link>
        <Link
          href={`/deals/${deal.id}/edit`}
          className="btn btn-plain"
        >
          Edit
        </Link>
      </div>

      <p className="title">{deal.value ? formatMoney(deal.value, deal.currency) : <span className="text-ink-2">No value yet</span>}</p>

      <section aria-labelledby="stage-heading" className="card">
        <h2 id="stage-heading" className="mb-3 font-semibold">
          Move to another stage
        </h2>
        <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} size="full" />
        {deal.stage === "won" && (
          <p className="mt-3 text-sm text-ink-2">A won deal makes them a customer.</p>
        )}
      </section>

      <dl className="grid gap-4 card sm:grid-cols-2">
        <Detail label="Service" value={deal.service} />
        <Detail label="Owner" value={owner?.name ?? null} />
        <Detail label="Expected close" value={deal.expected_close_date && formatDateOnly(deal.expected_close_date)} />
        <Detail label="In this stage since" value={formatDay(deal.stage_changed_at)} />
        {deal.closed_at && <Detail label={deal.stage === "won" ? "Won on" : "Lost on"} value={formatDay(deal.closed_at)} />}
        <Detail label="Added" value={formatDay(deal.created_at)} />
        {deal.stage === "lost" && (
          <div className="sm:col-span-2">
            <dt className="text-sm text-ink-2">Why it was lost</dt>
            <dd className="mt-1 whitespace-pre-wrap wrap-anywhere text-ink">{deal.lost_reason || "—"}</dd>
          </div>
        )}
      </dl>

      <section aria-labelledby="danger-heading" className="flex flex-col gap-3 pt-6 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <h2 id="danger-heading" className="font-semibold">
            Delete deal
          </h2>
          <p className="text-sm text-ink-2">This can&apos;t be undone. Mark it lost instead to keep a record.</p>
        </div>
        <ActionButton
          action={deleteDeal}
          fields={{ dealId: deal.id }}
          pendingLabel="Deleting…"
          confirm={{ title: `Delete “${deal.title}”?`, text: "It goes for everyone in your team, and you can't get it back." }}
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
      <dt className="text-sm text-ink-2">{label}</dt>
      <dd className="mt-1 wrap-anywhere text-ink">{value || "—"}</dd>
    </div>
  );
}
