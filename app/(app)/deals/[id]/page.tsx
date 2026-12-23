import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DEAL_BOX } from "@/components/deals/deal-link";
import { MoveStageForm } from "@/components/deals/move-stage-form";
import { PersonAvatar } from "@/components/look/person";
import { Facts, Section } from "@/components/look/section";
import { TopBar } from "@/components/look/top-bar";
import { ActionButton } from "@/components/ui/action-button";
import { BackLink } from "@/components/ui/back-link";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { listTeammates } from "@/lib/contacts/queries";
import { deleteDeal, moveDeal } from "@/lib/deals/actions";
import { getDeal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { STAGE_LABELS } from "@/lib/validation/deal";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Deal" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function DealPage({ params, searchParams }: PageProps<"/deals/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/deals" />
          <main className={PAGE}>
            <BackLink href="/deals">Deals</BackLink>
            <ListSkeleton label="Loading this deal" />
          </main>
        </>
      }
    >
      <DealDetails params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function DealDetails({ params, searchParams }: Pick<PageProps<"/deals/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/deals/${id}`);
  const { id: workspaceId, name: businessName, timezone: timeZone } = membership.workspace;
  const deal = await getDeal(workspaceId, id);
  if (!deal) notFound();

  const { saved } = await searchParams;
  const teammates = await listTeammates(workspaceId);
  const formatDay = (timestamp: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone }).format(new Date(timestamp));

  return (
    <>
      {saved === "created" && <ArrivalToast params={["saved"]} text="Deal added." />}
      {saved === "updated" && <ArrivalToast params={["saved"]} text="Changes saved." />}

      <TopBar current="/deals" business={businessName} />
      <main className={`${PAGE} animate-slide-in`}>
        <BackLink href="/deals">Deals</BackLink>

        <div className="flex items-start justify-between gap-3.5 pt-1">
          <h1 className="look-title min-w-0 pt-1.5 wrap-anywhere">{deal.title}</h1>
          <Link href={`/deals/${deal.id}/edit`} className="pill">
            Edit
          </Link>
        </div>

        <div className={`${DEAL_BOX} mt-3.5 p-4`}>
          <p className="num text-[26px] leading-tight font-black tracking-[-0.3px] wrap-anywhere">
            {deal.value ? formatMoney(deal.value, deal.currency) : "Not priced yet"}
          </p>
          <p className="small num mt-0.5 font-semibold text-ink-2">
            {STAGE_LABELS[deal.stage]} since {formatDay(deal.stage_changed_at)}
          </p>
          {deal.stage === "lost" && deal.lost_reason && <p className="look-body mt-2 whitespace-pre-wrap wrap-anywhere">Why it was lost: {deal.lost_reason}</p>}
          {deal.stage === "won" && <p className="look-body mt-2 text-ink-2">A won deal makes them a customer.</p>}
          <h2 className="mt-4 mb-1.5 text-sm font-extrabold">Move to another stage</h2>
          <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} size="full" />
        </div>

        <Section id="client" title="Client" action={{ href: `/follow-ups/new?contact=${deal.contact.id}&deal=${deal.id}`, label: "Add follow-up" }}>
          <Link
            href={`/contacts/${deal.contact.id}`}
            className="-mx-4 flex items-center gap-3 px-4 py-2 -outline-offset-2 hover:bg-selected sm:-mx-6 sm:rounded-card sm:px-6"
          >
            <PersonAvatar id={deal.contact.id} name={deal.contact.full_name} />
            <span className="look-name min-w-0 flex-1">{deal.contact.full_name}</span>
            <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" weight={2.2} />
          </Link>
        </Section>

        <Section id="details" title="Details">
          <Facts
            facts={[
              { label: "Service", value: deal.service },
              { label: "Looked after by", value: teammates.find((t) => t.id === deal.owner_id)?.name },
              { label: "Expected close", value: deal.expected_close_date && formatDateOnly(deal.expected_close_date) },
              { label: deal.stage === "won" ? "Won on" : "Lost on", value: deal.closed_at && formatDay(deal.closed_at) },
              { label: "Added", value: formatDay(deal.created_at) },
            ]}
          />
        </Section>

        <Section id="danger" title="Delete deal">
          <p className="look-body mb-3 text-ink-2">You can&apos;t get it back. To keep a record, move it to Lost instead.</p>
          <ActionButton
            action={deleteDeal}
            fields={{ dealId: deal.id }}
            pendingLabel="Deleting…"
            confirm={{ title: `Delete “${deal.title}”?`, text: "It goes for everyone in your team, and you can't get it back." }}
            tone="danger"
          >
            Delete deal
          </ActionButton>
        </Section>
      </main>
    </>
  );
}
