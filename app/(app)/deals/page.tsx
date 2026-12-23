import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealCard } from "@/components/deals/deal-card";
import { STAGE_TEXT, StageBadge } from "@/components/deals/stage-badge";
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

export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <div className="flex animate-fade flex-col gap-3">
      <div className="flex items-center justify-between gap-3">
        <h1 className="title">Deals</h1>
        <Link href="/deals/new" className="btn btn-soft px-4">
          <Icon name="plus" className="size-[18px]" weight={2.4} />
          Add deal
        </Link>
      </div>
      <Suspense fallback={<ListSkeleton label="Loading your deals" />}>
        <DealsContent searchParams={searchParams} />
      </Suspense>
    </div>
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
      {totalDeals === 0 ? (
        <EmptyState />
      ) : (
        <>
          <section aria-label="Open deals">
            <p className="num text-[15px] text-ink-2 wrap-anywhere">
              <strong className="text-ink">{openValue}</strong> still open across {openCount} {openCount === 1 ? "deal" : "deals"}.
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
            <DealList workspaceId={workspaceId} filters={filters} totals={totals} />
          )}
        </>
      )}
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
        <FormAlert tone="info">
          Showing the {BOARD_OPEN_LIMIT} most recently changed open deals. Use the list to see them all.
        </FormAlert>
      )}
      {STAGES.filter((stage) => totals[stage].count > 0).map((stage) => {
        const total = totals[stage];
        const headingId = `stage-${stage}`;
        return (
          <section key={stage} aria-labelledby={headingId} className="mt-2">
            <div className="flex items-baseline justify-between gap-3">
              <h2 id={headingId} className={`small num font-extrabold ${STAGE_TEXT[stage]}`}>
                {STAGE_LABELS[stage]} ({total.count})
              </h2>
              <span className="small num text-right font-bold text-ink-2">{stageValue(total)}</span>
            </div>
            <ul>
              {deals
                .filter((d) => d.stage === stage)
                .map((deal) => (
                  <DealCard key={deal.id} deal={deal} today={today} />
                ))}
            </ul>
            {(stage === "won" || stage === "lost") && total.count > BOARD_CLOSED_LIMIT && (
              <Link href={dealsHref({ view: "list", stage })} className="btn btn-text -ml-3">
                See all {total.count} {STAGE_LABELS[stage].toLowerCase()} deals
              </Link>
            )}
          </section>
        );
      })}
    </>
  );
}

async function DealList({ workspaceId, filters, totals }: { workspaceId: string; filters: DealFilters; totals: Record<string, StageTotal> }) {
  const { deals, total } = await listDeals(workspaceId, filters);

  return (
    <>
      <nav aria-label="Filter by stage" className="flex flex-wrap gap-2">
        {[undefined, ...STAGES].map((stage) => (
          <Link key={stage ?? "all"} href={dealsHref({ view: "list", stage })} aria-current={filters.stage === stage ? "page" : undefined} className="chip num px-3.5">
            {stage ? `${STAGE_LABELS[stage]} (${totals[stage].count})` : "All"}
          </Link>
        ))}
      </nav>

      {deals.length === 0 ? (
        <section className="flex flex-col items-start gap-1">
          <h2 className="text-[15px] font-normal text-ink-2">No deals in this stage.</h2>
          <Link href={dealsHref({ view: "list" })} className="btn btn-text -ml-3">
            Show all deals
          </Link>
        </section>
      ) : (
        <>
          <p className="small num text-ink-2" aria-live="polite">
            {total} {total === 1 ? "deal" : "deals"}
          </p>
          <ul>
            {deals.map((deal) => (
              <li key={deal.id}>
                <Link href={`/deals/${deal.id}`} className="press flex min-h-14 items-center justify-between gap-3 rounded-xl py-2">
                  <span className="flex min-w-0 flex-col items-start gap-1">
                    <span className="font-semibold wrap-anywhere">{deal.title}</span>
                    <span className="small num text-ink-2 wrap-anywhere">
                      {[deal.contact.full_name, deal.service, deal.expected_close_date && `Close ${formatDateOnly(deal.expected_close_date)}`]
                        .filter(Boolean)
                        .join(" · ")}
                    </span>
                    <StageBadge stage={deal.stage} />
                  </span>
                  <span className="num shrink-0 text-[15px] font-bold">{deal.value ? formatMoney(deal.value, deal.currency) : "Not priced yet"}</span>
                </Link>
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
    <section className="flex flex-col items-center gap-3 px-3 pt-10 text-center">
      <h2 className="text-[22px] font-extrabold">No deals yet</h2>
      <p className="max-w-80 text-ink-2">A deal is a piece of work you hope to win, like a website or an event. Add one to see what you could win.</p>
      <Link href="/deals/new" className="btn btn-main mt-1.5">
        Add your first deal
      </Link>
    </section>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
