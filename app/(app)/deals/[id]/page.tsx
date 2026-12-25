import type { Metadata } from "next";
import { PassTo } from "@/components/team/pass-to";
import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { movable, priceOf } from "@/components/deals/deal-card";
import { MoveButton, MoveTo } from "@/components/deals/move-deal";
import { Steps } from "@/components/deals/steps";
import { NextFollowUp } from "@/components/follow-ups/next-follow-up";
import { PersonAvatar } from "@/components/look/person";
import { Facts, Section } from "@/components/look/section";
import { TopBar } from "@/components/look/top-bar";
import { ActionButton } from "@/components/ui/action-button";
import { BackLink } from "@/components/ui/back-link";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { listTeammates } from "@/lib/contacts/queries";
import { deleteDeal } from "@/lib/deals/actions";
import { getDeal } from "@/lib/deals/queries";
import { listContactFollowUps } from "@/lib/follow-ups/queries";
import { formatDateOnly, nowIn } from "@/lib/format/date";
import { isOpenStage, nextStage } from "@/lib/validation/deal";
import { stageLabels } from "@/lib/deals/stage-names";
import { QuotationList } from "@/components/quotations/quotation-parts";
import { createQuotation } from "@/lib/quotations/actions";
import { listQuotations } from "@/lib/quotations/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { dueState } from "@/supabase/functions/_shared/due";
import { CountIn } from "@/components/ui/count-in";

export const metadata: Metadata = { title: "Deal" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function DealPage({ params, searchParams }: PageProps<"/deals/[id]">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/deals" />
          <main id="content" className={PAGE}>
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
  const STAGE_LABELS = stageLabels(membership.workspace.stage_names);
  const deal = await getDeal(workspaceId, id);
  if (!deal) notFound();

  const { saved } = await searchParams;
  const [teammates, followUps, quotations, tier] = await Promise.all([
    listTeammates(workspaceId),
    listContactFollowUps(workspaceId, deal.contact.id),
    listQuotations(workspaceId, { dealId: deal.id }),
    getTier(workspaceId),
  ]);
  const canPass = teammates.length > 1 && hasFeature(tier, "team_results");
  const now = nowIn(timeZone);
  const soonest = followUps.open.at(0);
  // Someone waiting comes before moving the deal on.
  const due = soonest !== undefined && dueState(soonest, now) !== "upcoming";
  const next = nextStage(deal.stage);
  const formatDay = (timestamp: string) => new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone }).format(new Date(timestamp));

  return (
    <>
      {saved === "created" && <ArrivalToast params={["saved"]} text="Deal added." />}
      {saved === "updated" && <ArrivalToast params={["saved"]} text="Changes saved." />}
      {saved === "quote-deleted" && <ArrivalToast params={["saved"]} text="The quotation was deleted." />}

      <TopBar current="/deals" business={businessName} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/deals">Deals</BackLink>

        <div className="flex items-start gap-3.5 pt-2">
          <PersonAvatar id={deal.contact.id} name={deal.contact.full_name} size="large" />
          <div className="min-w-0 flex-1">
            <h1 className="look-title wrap-anywhere">{deal.title}</h1>
            <p className="look-body text-ink-2 wrap-anywhere">{deal.contact.full_name}</p>
          </div>
          <Link href={`/deals/${deal.id}/edit`} className="pill">
            Edit
          </Link>
        </div>

        <section aria-label="Progress" className="mt-4 rounded-[20px] border-[1.5px] border-line bg-surface p-4">
          <p className="look-headline num">{priceOf(deal) ? <CountIn value={priceOf(deal)!} /> : "Not priced yet"}</p>
          <p className="small num mt-0.5 mb-3 font-semibold text-ink-2">
            {isOpenStage(deal.stage) ? "In this stage" : STAGE_LABELS[deal.stage]} since {formatDay(deal.stage_changed_at)}
          </p>
          <Steps stage={deal.stage} />
          {deal.stage === "lost" && deal.lost_reason && <p className="look-body whitespace-pre-wrap wrap-anywhere">Why it was lost: {deal.lost_reason}</p>}
          <div className="flex flex-wrap gap-2 pt-4">
            {next && (
              <MoveTo deal={movable(deal)} stage={next} className={`pill pill-wide ${due ? "" : "pill-main"}`}>
                {next === "won" ? "Mark as won" : `Move to ${STAGE_LABELS[next]}`}
              </MoveTo>
            )}
            <MoveButton deal={movable(deal)} className="pill pill-wide">
              {next ? "Other stage" : "Move to another stage"}
            </MoveButton>
          </div>
        </section>

        {isOpenStage(deal.stage) && (
          <Section id="follow-up" title="Next follow-up" action={{ href: `/follow-ups/new?contact=${deal.contact.id}&deal=${deal.id}`, label: "Add follow-up" }}>
            {soonest ? (
              <ul>
                <NextFollowUp
                  followUp={soonest}
                  now={now}
                  contact={deal.contact}
                  assignee={teammates.length > 1 ? (teammates.find((t) => t.id === soonest.assignee_id)?.name ?? "anyone") : undefined}
                  main={due}
                />
              </ul>
            ) : (
              <p className="look-body text-ink-2">Nothing planned with {deal.contact.full_name}.</p>
            )}
          </Section>
        )}

        <Section id="quotations" title="Quotations">
          {quotations.length === 0 ? (
            <p className="look-body pb-3 text-ink-2">Send {deal.contact.full_name} a quotation with your prices, discount and tax.</p>
          ) : (
            <QuotationList quotations={quotations} today={now.today} />
          )}
          <div className="pt-2">
            <ActionButton action={createQuotation} fields={{ dealId: deal.id }} pendingLabel="Starting…">
              New quotation
            </ActionButton>
          </div>
        </Section>

        <Section id="client" title="Client">
          <Link
            href={`/contacts/${deal.contact.id}`}
            className="-mx-4 flex items-center gap-3 px-4 py-2 -outline-offset-2 hover:bg-green-50 sm:-mx-6 sm:rounded-card sm:px-6"
          >
            <PersonAvatar id={deal.contact.id} name={deal.contact.full_name} />
            <span className="look-name min-w-0 flex-1">{deal.contact.full_name}</span>
            <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
          </Link>
        </Section>

        <Section id="details" title="Details">
          {canPass && (
            <div className="pb-3">
              <PassTo kind="deal" id={deal.id} title={deal.title} ownerId={deal.owner_id} teammates={teammates} />
            </div>
          )}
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

        <div className="pt-6">
          <Fold label="More options">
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
        </Fold>
        </div>
      </main>
    </>
  );
}
