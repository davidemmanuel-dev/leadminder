import type { Metadata } from "next";
import { StageName } from "@/components/deals/stage-names";
import { TIPS } from "@/lib/help/tips";
import Link from "next/link";
import { Suspense } from "react";
import { DealCard, LaneCard } from "@/components/deals/deal-card";
import { MomentArt } from "@/components/follow-ups/moment-art";
import { ChipMenu } from "@/components/look/chip-menu";
import { DeskHeader, StatCard, StatGrid } from "@/components/desk/desk";
import { Icon } from "@/components/ui/icon";
import { TopBar } from "@/components/look/top-bar";
import { FormAlert } from "@/components/ui/form-alert";
import { Dot } from "@/components/ui/option";
import { Pager } from "@/components/ui/pager";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import {
  BOARD_CLOSED_LIMIT,
  BOARD_OPEN_LIMIT,
  DEALS_PAGE_SIZE,
  getOpenPipelineTotal,
  getStageTotals,
  listBoardDeals,
  listDeals,
  type Deal,
  type StageTotal,
  countLateDeals,
} from "@/lib/deals/queries";
import { DEAL_GROUPS, STAGE_DOTS } from "@/lib/deals/stages";
import { todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { dealFiltersSchema, isOpenStage, STAGE_LABELS, STAGES, type DealFilters, type Stage } from "@/lib/validation/deal";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Deals" };

function dealsHref(filters: Partial<DealFilters>) {
  const params = new URLSearchParams();
  if (filters.view === "board") params.set("view", "board");
  if (filters.stage) params.set("stage", filters.stage);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/deals?${query}` : "/deals";
}

const COLUMN = "mx-auto max-w-[640px] px-4 sm:px-6";
const PAGE = `${COLUMN} pt-3.5`;

export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/deals" />
          <main id="content" className={`${PAGE} desk-page desk-pad`}>
            <h1 className="look-title flex min-h-11 items-center">Deals</h1>
            <ListSkeleton label="Loading your deals" avatars />
          </main>
        </>
      }
    >
      <DealsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function DealsContent({ searchParams }: Pick<PageProps<"/deals">, "searchParams">) {
  const { membership } = await requireWorkspace("/deals");
  const workspaceId = membership.workspace.id;
  const raw = await searchParams;
  const filters = dealFiltersSchema.parse({ view: first(raw.view), stage: first(raw.stage), page: first(raw.page) });
  const today = todayIn(membership.workspace.timezone);
  const [totals, open, late] = await Promise.all([getStageTotals(workspaceId), getOpenPipelineTotal(workspaceId), countLateDeals(workspaceId, today)]);
  const board = filters.view === "board";
  const totalDeals = STAGES.reduce((sum, stage) => sum + totals[stage].count, 0);
  const openCount = open.reduce((sum, row) => sum + row.deal_count, 0);
  const openValue = open.length ? open.map((row) => formatMoney(row.total_value, row.currency)).join(" + ") : formatMoney("0", membership.workspace.currency);

  // Phones have a narrow box for this, so they get the short form (₦570K).
  const openShort = open.length ? open.map((row) => formatMoney(row.total_value, row.currency, { compact: true })).join(" + ") : openValue;

  return (
    <>
      {first(raw.deleted) && <ArrivalToast params={["deleted"]} text="The deal was deleted." />}
      <TopBar current="/deals" business={membership.workspace.name} />
      {totalDeals === 0 ? (
        <main id="content" className={`${PAGE} animate-fade`}>
          <h1 className="sr-only">Deals</h1>
          <EmptyState />
        </main>
      ) : (
        <main id="content" className="animate-fade">
          <div className={`${PAGE} desk-page desk-pad`}>
            <div className="page-top">
              <DeskHeader
                title="Deals"
                tip={TIPS.deals}
                description="Every opportunity, from first enquiry to won."
                actions={
                  <Link href="/deals/new" className="pill pill-main hidden lg:inline-flex">
                    <Icon name="plus" className="size-4" />
                    Add deal
                  </Link>
                }
              />
              <StatGrid>
                <StatCard main label="Open pipeline" value={openValue} short={openShort} hint={`${openCount} open ${openCount === 1 ? "deal" : "deals"}`} icon={<Icon name="pipeline" className="size-4" />} />
                <StatCard label="Overdue" value={late} hint="Open deals past their expected close date" icon={<Icon name="late" className="size-4" />} />
                <StatCard label="Won" value={stageValue(totals.won) || formatMoney("0", membership.workspace.currency)} hint={`${totals.won.count} ${totals.won.count === 1 ? "deal" : "deals"}`} icon={<Icon name="won" className="size-4" />} />
                <StatCard desk label="Lost" value={totals.lost.count} hint={totals.lost.count === 1 ? "1 deal" : `${totals.lost.count} deals`} icon={<Icon name="lost" className="size-4" />} />
              </StatGrid>
            </div>
            <nav aria-label="View" className="segments">
              {(["list", "board"] as const).map((view) => (
                <Link key={view} href={dealsHref({ view })} aria-current={filters.view === view ? "page" : undefined} className="segment">
                  {view === "board" ? "By stage" : "List"}
                </Link>
              ))}
            </nav>
            {!board && (
              <>
                <StageChips chosen={filters.stage} totals={totals} totalDeals={totalDeals} />
                {filters.stage ? <OneStage workspaceId={workspaceId} filters={filters} today={today} /> : <Overview workspaceId={workspaceId} totals={totals} today={today} />}
              </>
            )}
          </div>
          {board && <Lanes workspaceId={workspaceId} totals={totals} today={today} />}
        </main>
      )}
    </>
  );
}

type BoardProps = { workspaceId: string; totals: Record<Stage, StageTotal>; today: string };

function MoreInList({ stage, total }: { stage: Stage; total: StageTotal }) {
  if ((stage !== "won" && stage !== "lost") || total.count <= BOARD_CLOSED_LIMIT) return null;
  return (
    <Link href={dealsHref({ stage })} className="link inline-flex min-h-11 items-center text-[15px]">
      {/* Only for Won and Lost, whose names never change. */}
      See all {total.count} {STAGE_LABELS[stage].toLowerCase()} deals
    </Link>
  );
}

function CutShort({ deals }: { deals: Deal[] }) {
  if (deals.filter((d) => isOpenStage(d.stage)).length < BOARD_OPEN_LIMIT) return null;
  return (
    <div className="pt-4">
      <FormAlert tone="info">Showing the {BOARD_OPEN_LIMIT} most recently changed open deals. Choose a stage in the list to see them all.</FormAlert>
    </div>
  );
}

/** Closest to paying first, each with how far it has come. */
async function Overview({ workspaceId, totals, today }: BoardProps) {
  const deals = await listBoardDeals(workspaceId);
  return (
    <>
      <CutShort deals={deals} />
      {DEAL_GROUPS.map(({ key, label, stages }) => {
        const here = stages.flatMap((stage) => deals.filter((d) => d.stage === stage));
        if (here.length === 0) return null;
        return (
          <section key={key} aria-labelledby={`group-${key}`} className="pt-4">
            <h2 id={`group-${key}`} className="look-heading num pb-2 text-ink-2">
              {label} ({stages.reduce((sum, stage) => sum + totals[stage].count, 0)})
            </h2>
            <ul className="flex flex-col gap-2.5 lg:grid lg:grid-cols-2 xl:grid-cols-3">
              {here.map((deal) => (
                <DealCard key={deal.id} deal={deal} today={today} />
              ))}
            </ul>
            {stages.map((stage) => (
              <MoreInList key={stage} stage={stage} total={totals[stage]} />
            ))}
          </section>
        );
      })}
    </>
  );
}

/** A lane for each stage, to swipe through. */
async function Lanes({ workspaceId, totals, today }: BoardProps) {
  const deals = await listBoardDeals(workspaceId);
  return (
    <>
      <div className={`${COLUMN} lg:max-w-[1120px] lg:px-8`}>
        <CutShort deals={deals} />
      </div>
      <div role="group" aria-label="Stages" tabIndex={0} className="lanes">
        {STAGES.map((stage) => {
          const total = totals[stage];
          const headingId = `stage-${stage}`;
          return (
            <section key={stage} aria-labelledby={headingId} className="flex min-h-72 flex-col gap-2.5 rounded-[20px] bg-soft p-2">
              <div className="flex items-center gap-2 px-2 pt-1.5">
                <Dot colour={STAGE_DOTS[stage]} />
                <h2 id={headingId} className="look-name num">
                  <StageName stage={stage} /> ({total.count})
                </h2>
                <span className="small num ml-auto text-right font-bold text-ink-2">{stageValue(total)}</span>
              </div>
              {total.count === 0 ? (
                <p className="look-body px-2 text-ink-2">No deals here.</p>
              ) : (
                <ul className="flex flex-col gap-2">
                  {deals
                    .filter((d) => d.stage === stage)
                    .map((deal) => (
                      <LaneCard key={deal.id} deal={deal} today={today} />
                    ))}
                </ul>
              )}
              <div className="px-2">
                <MoreInList stage={stage} total={total} />
              </div>
            </section>
          );
        })}
      </div>
    </>
  );
}

type StageChipsProps = { chosen?: Stage; totals: Record<Stage, StageTotal>; totalDeals: number };

function StageChips({ chosen, totals, totalDeals }: StageChipsProps) {
  return (
    <>
    <div className="pt-3.5">
      <ChipMenu
        name="Stage"
        items={[undefined, ...STAGES].map((stage) => ({
          key: stage ?? "all",
          href: dealsHref({ stage }),
          current: chosen === stage,
          label: stage ? (
            <>
              <StageName stage={stage} /> {totals[stage].count}
            </>
          ) : (
            `All ${totalDeals}`
          ),
        }))}
      />
    </div>
    <nav aria-label="Filter by stage" className="chip-row desk-chips -mx-4 sm:-mx-6">
      {[undefined, ...STAGES].map((stage) => (
        <Link key={stage ?? "all"} href={dealsHref({ stage })} aria-current={chosen === stage ? "page" : undefined} className="look-chip num inline-flex items-center">
          {stage ? (
            <>
              <StageName stage={stage} /> {totals[stage].count}
            </>
          ) : (
            `All ${totalDeals}`
          )}
        </Link>
      ))}
    </nav>
    </>
  );
}

/** Every deal in one stage, a page at a time. */
async function OneStage({ workspaceId, filters, today }: { workspaceId: string; filters: DealFilters; today: string }) {
  const { deals, total } = await listDeals(workspaceId, filters);

  return (
    <>
      {deals.length === 0 ? (
        <section className="flex flex-col items-start gap-1">
          <h2 className="look-body text-ink-2">No deals in this stage.</h2>
          <Link href={dealsHref({})} className="link flex min-h-11 items-center text-[15px]">
            Show all deals
          </Link>
        </section>
      ) : (
        <>
          {/* The chips already show the numbers; this says them aloud. */}
          <p className="sr-only" aria-live="polite">
            {total} {total === 1 ? "deal" : "deals"}
          </p>
          <ul className="flex flex-col gap-2.5 pt-2.5 pb-2 lg:grid lg:grid-cols-2 xl:grid-cols-3">
            {deals.map((deal) => (
              <DealCard key={deal.id} deal={deal} today={today} />
            ))}
          </ul>
          <Pager page={filters.page} pages={Math.ceil(total / DEALS_PAGE_SIZE)} href={(page) => dealsHref({ ...filters, page })} />
        </>
      )}
    </>
  );
}

/** The stage's total value, as added up by the database; one amount per currency. */
function stageValue(total: StageTotal) {
  const amounts = total.values.filter((v) => v.amount !== "0");
  return amounts.map((v) => formatMoney(v.amount, v.currency, { compact: true })).join(" + ");
}

function EmptyState() {
  return (
    <section data-empty className="mx-auto flex max-w-[390px] flex-col items-center gap-3.5 px-2 pt-2 text-center">
      <MomentArt />
      <h2 className="mt-1 look-headline text-balance">No deals yet</h2>
      <p className="look-body max-w-[300px] text-ink-2">A deal is something you hope to sell, like a flat or a wedding website. Add one to see what you could earn.</p>
      <Link href="/deals/new" className="pill pill-main pill-big mt-1.5 w-full">
        Add your first deal
      </Link>
    </section>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
