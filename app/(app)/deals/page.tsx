import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealCard } from "@/components/deals/deal-card";
import { DEAL_BOX, DealLink } from "@/components/deals/deal-link";
import { ShopDrawing } from "@/components/follow-ups/shop-drawing";
import { TopBar } from "@/components/look/top-bar";
import { FormAlert } from "@/components/ui/form-alert";
import { Icon } from "@/components/ui/icon";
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
  type StageTotal,
} from "@/lib/deals/queries";
import { formatDateOnly, todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { dealFiltersSchema, STAGE_LABELS, STAGES, type DealFilters } from "@/lib/validation/deal";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Deals" };

function dealsHref(filters: Partial<DealFilters>) {
  const params = new URLSearchParams();
  if (filters.view === "list") params.set("view", "list");
  if (filters.stage) params.set("stage", filters.stage);
  if (filters.page && filters.page > 1) params.set("page", String(filters.page));
  const query = params.toString();
  return query ? `/deals?${query}` : "/deals";
}

const PAGE = "mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6";

export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/deals" />
          <main className={PAGE}>
            <h1 className="look-title flex min-h-11 items-center">Deals</h1>
            <ListSkeleton label="Loading your deals" />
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
  const [totals, open] = await Promise.all([getStageTotals(workspaceId), getOpenPipelineTotal(workspaceId)]);
  const totalDeals = STAGES.reduce((sum, stage) => sum + totals[stage].count, 0);
  const openCount = open.reduce((sum, row) => sum + row.deal_count, 0);
  const openValue = open.length ? open.map((row) => formatMoney(row.total_value, row.currency)).join(" + ") : formatMoney("0", membership.workspace.currency);

  return (
    <>
      {first(raw.deleted) && <ArrivalToast params={["deleted"]} text="The deal was deleted." />}
      <TopBar current="/deals" business={membership.workspace.name} />
      <main className={`${PAGE} animate-fade`}>
        {totalDeals === 0 ? (
          <>
            <h1 className="sr-only">Deals</h1>
            <EmptyState />
          </>
        ) : (
          <>
            <div className="flex min-h-11 items-center justify-between gap-3">
              <h1 className="look-title">Deals</h1>
              <Link href="/deals/new" className="pill">
                <Icon name="plus" className="size-4" weight={2.4} />
                Add deal
              </Link>
            </div>
            <section aria-label="Open deals" className="pt-2 pb-4">
              <p className="num text-[26px] leading-tight font-black tracking-[-0.3px] wrap-anywhere">{openValue}</p>
              <p className="look-body num text-ink-2">
                still open across {openCount} {openCount === 1 ? "deal" : "deals"}
              </p>
            </section>
            <nav aria-label="View" className="segments">
              {(["board", "list"] as const).map((view) => (
                <Link key={view} href={dealsHref({ view })} aria-current={filters.view === view ? "page" : undefined} className="segment">
                  {view === "board" ? "By stage" : "List"}
                </Link>
              ))}
            </nav>
            {filters.view === "board" ? (
              <Board workspaceId={workspaceId} totals={totals} today={todayIn(membership.workspace.timezone)} />
            ) : (
              <DealList workspaceId={workspaceId} filters={filters} totals={totals} totalDeals={totalDeals} />
            )}
          </>
        )}
      </main>
    </>
  );
}

/** Deals grouped by stage. Stages without any deals are left out. */
async function Board({ workspaceId, totals, today }: { workspaceId: string; totals: Record<string, StageTotal>; today: string }) {
  const deals = await listBoardDeals(workspaceId);
  const openShown = deals.filter((d) => d.stage !== "won" && d.stage !== "lost").length;

  return (
    <>
      {openShown >= BOARD_OPEN_LIMIT && (
        <div className="pt-4">
          <FormAlert tone="info">Showing the {BOARD_OPEN_LIMIT} most recently changed open deals. Use the list to see them all.</FormAlert>
        </div>
      )}
      {STAGES.filter((stage) => totals[stage].count > 0).map((stage) => {
        const total = totals[stage];
        const headingId = `stage-${stage}`;
        return (
          <section key={stage} aria-labelledby={headingId} className="pt-6">
            <div className="flex items-baseline justify-between gap-3 pb-2">
              <h2 id={headingId} className="look-heading num text-ink-2">
                {STAGE_LABELS[stage]} ({total.count})
              </h2>
              <span className="small num text-right font-bold text-ink-2">{stageValue(total)}</span>
            </div>
            <ul className="flex flex-col gap-2">
              {deals
                .filter((d) => d.stage === stage)
                .map((deal) => (
                  <DealCard key={deal.id} deal={deal} today={today} />
                ))}
            </ul>
            {(stage === "won" || stage === "lost") && total.count > BOARD_CLOSED_LIMIT && (
              <Link href={dealsHref({ view: "list", stage })} className="link inline-flex min-h-11 items-center text-[15px]">
                See all {total.count} {STAGE_LABELS[stage].toLowerCase()} deals
              </Link>
            )}
          </section>
        );
      })}
    </>
  );
}

type DealListProps = { workspaceId: string; filters: DealFilters; totals: Record<string, StageTotal>; totalDeals: number };

async function DealList({ workspaceId, filters, totals, totalDeals }: DealListProps) {
  const { deals, total } = await listDeals(workspaceId, filters);

  return (
    <>
      <nav aria-label="Filter by stage" className="flex flex-wrap gap-2 pt-3.5 pb-4">
        {[undefined, ...STAGES].map((stage) => (
          <Link key={stage ?? "all"} href={dealsHref({ view: "list", stage })} aria-current={filters.stage === stage ? "page" : undefined} className="look-chip num inline-flex items-center">
            {stage ? `${STAGE_LABELS[stage]} ${totals[stage].count}` : `All ${totalDeals}`}
          </Link>
        ))}
      </nav>

      {deals.length === 0 ? (
        <section className="flex flex-col items-start gap-1">
          <h2 className="look-body text-ink-2">No deals in this stage.</h2>
          <Link href={dealsHref({ view: "list" })} className="link flex min-h-11 items-center text-[15px]">
            Show all deals
          </Link>
        </section>
      ) : (
        <>
          {/* The chips already show the numbers; this says them aloud. */}
          <p className="sr-only" aria-live="polite">
            {total} {total === 1 ? "deal" : "deals"}
          </p>
          <ul className="flex flex-col gap-2 pb-2">
            {deals.map((deal) => (
              <li key={deal.id} className={DEAL_BOX}>
                <DealLink deal={deal}>
                  {STAGE_LABELS[deal.stage]} · {deal.contact.full_name}
                  {deal.service && ` · ${deal.service}`}
                  {deal.expected_close_date && ` · Close ${formatDateOnly(deal.expected_close_date)}`}
                </DealLink>
              </li>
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
    <section className="mx-auto flex max-w-[390px] flex-col items-center gap-3.5 px-2 pt-2 text-center">
      <ShopDrawing />
      <h2 className="mt-1 text-[26px] leading-[1.15] font-black tracking-[-0.3px] text-balance">No deals yet</h2>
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
