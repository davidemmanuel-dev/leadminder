import { CalendarClock, CircleCheck, CircleX, KanbanSquare, List, Plus, Wallet } from "lucide-react";
import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealCard } from "@/components/deals/deal-card";
import { STAGE_DOT, StageBadge } from "@/components/deals/stage-badge";
import { ArrowIcon } from "@/components/motion/arrow-icon";
import { Toast } from "@/components/motion/toast";
import { CountBadge } from "@/components/ui/badge";
import { ButtonLink } from "@/components/ui/button";
import { FormAlert } from "@/components/ui/form-alert";
import { PageHeader } from "@/components/ui/page-header";
import { Segmented } from "@/components/ui/segmented";
import { StatCard, StatGrid } from "@/components/ui/stat-card";
import {
  BOARD_CLOSED_LIMIT,
  BOARD_OPEN_LIMIT,
  countOverdueDeals,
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

const plural = (n: number, word: string) => `${n} ${word}${n === 1 ? "" : "s"}`;

export default function DealsPage({ searchParams }: PageProps<"/deals">) {
  return (
    <div className="space-y-6">
      <PageHeader
        title="Deals"
        description="Every opportunity, from first enquiry to won."
        actions={
          <ButtonLink href="/deals/new">
            <Plus aria-hidden="true" className="size-4" />
            Add deal
          </ButtonLink>
        }
      />
      <Suspense fallback={<BoardSkeleton />}>
        <DealsContent searchParams={searchParams} />
      </Suspense>
    </div>
  );
}

async function DealsContent({ searchParams }: Pick<PageProps<"/deals">, "searchParams">) {
  const { membership } = await requireWorkspace("/deals");
  const workspaceId = membership.workspace.id;
  const today = todayIn(membership.workspace.timezone);
  const raw = await searchParams;
  const filters = dealFiltersSchema.parse({ view: first(raw.view), stage: first(raw.stage), page: first(raw.page) });
  const [totals, open, overdue] = await Promise.all([
    getStageTotals(workspaceId),
    getOpenPipelineTotal(workspaceId),
    countOverdueDeals(workspaceId, today),
  ]);
  const totalDeals = STAGES.reduce((sum, stage) => sum + totals[stage].count, 0);
  const openCount = open.reduce((sum, row) => sum + row.deal_count, 0);

  return (
    // Animation 12: the real content replaces the loading placeholders with a blurred cross-fade.
    <div className="lm-reveal space-y-5">
      {first(raw.deleted) && <Toast message="The deal was deleted." />}

      {totalDeals > 0 && (
        <StatGrid>
          <StatCard
            emphasis
            label="Open pipeline"
            value={open.length ? open.map((row) => formatMoney(row.total_value, row.currency)).join(" + ") : formatMoney("0", membership.workspace.currency)}
            hint={plural(openCount, "open deal")}
            icon={<Wallet className="size-4" />}
          />
          <StatCard label="Overdue" value={String(overdue)} hint="Open deals past their expected close date" icon={<CalendarClock className="size-4" />} />
          <StatCard
            label="Won"
            value={totals.won.values.length ? totals.won.values.map((v) => formatMoney(v.amount, v.currency)).join(" + ") : String(totals.won.count)}
            hint={plural(totals.won.count, "deal")}
            icon={<CircleCheck className="size-4" />}
          />
          <StatCard label="Lost" value={String(totals.lost.count)} hint={plural(totals.lost.count, "deal")} icon={<CircleX className="size-4" />} />
        </StatGrid>
      )}

      <Segmented
        label="View"
        options={[
          { key: "board", href: dealsHref({ view: "board" }), label: <><KanbanSquare aria-hidden="true" className="size-4" />Board</>, active: filters.view === "board" },
          { key: "list", href: dealsHref({ view: "list" }), label: <><List aria-hidden="true" className="size-4" />List</>, active: filters.view === "list" },
        ]}
      />

      {totalDeals === 0 ? (
        <EmptyState />
      ) : filters.view === "board" ? (
        <Board workspaceId={workspaceId} totals={totals} today={today} />
      ) : (
        <DealList workspaceId={workspaceId} filters={filters} totals={totals} />
      )}
    </div>
  );
}

async function Board({ workspaceId, totals, today }: { workspaceId: string; totals: Record<string, StageTotal>; today: string }) {
  const deals = await listBoardDeals(workspaceId);
  const openShown = deals.filter((d) => d.stage !== "won" && d.stage !== "lost").length;

  return (
    <div className="space-y-3">
      {openShown >= BOARD_OPEN_LIMIT && (
        <FormAlert tone="info">
          Showing the {BOARD_OPEN_LIMIT} most recently changed open deals. Use the list view to see them all.
        </FormAlert>
      )}
      <p className="hidden text-sm text-muted lg:block">Move a deal with the drop-down on its card. Scroll sideways to see every stage.</p>
      {/* `relative` keeps the cards' hidden labels inside the scrolling area, so the page itself never scrolls sideways. */}
      <div
        role="region"
        aria-label="Pipeline board"
        tabIndex={0}
        className="relative -mx-4 overflow-x-auto px-4 pb-2 focus-visible:outline-2 focus-visible:outline-accent sm:-mx-6 sm:px-6 lg:-mx-8 lg:px-8"
      >
        <div className="grid gap-4 lg:flex lg:w-max">
          {STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            const total = totals[stage];
            return (
              <section
                key={stage}
                aria-label={`${STAGE_LABELS[stage]}, ${plural(total.count, "deal")}`}
                className="rounded-xl border border-line bg-sunken p-3 lg:w-72 lg:shrink-0"
              >
                <div className="mb-3 flex items-center justify-between gap-2 px-1">
                  <h2 className="flex items-center gap-2 font-semibold">
                    <span aria-hidden="true" className={`size-2 rounded-full ${STAGE_DOT[stage]}`} />
                    {STAGE_LABELS[stage]}
                    <CountBadge>{total.count}</CountBadge>
                  </h2>
                  <span className="tabular text-right text-sm text-muted">{stageValue(total)}</span>
                </div>
                {stageDeals.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-line-strong p-4 text-center text-sm text-faint">No deals yet</p>
                ) : (
                  <ul className="space-y-3">
                    {stageDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} today={today} />
                    ))}
                  </ul>
                )}
                {(stage === "won" || stage === "lost") && total.count > BOARD_CLOSED_LIMIT && (
                  <Link href={dealsHref({ view: "list", stage })} className="mt-3 inline-flex items-center gap-1 px-1 text-sm font-medium text-accent">
                    See all {total.count} {STAGE_LABELS[stage].toLowerCase()} deals
                    <ArrowIcon />
                  </Link>
                )}
              </section>
            );
          })}
        </div>
      </div>
    </div>
  );
}

async function DealList({ workspaceId, filters, totals }: { workspaceId: string; filters: DealFilters; totals: Record<string, StageTotal> }) {
  const { deals, total } = await listDeals(workspaceId, filters);
  const pages = Math.max(1, Math.ceil(total / DEALS_PAGE_SIZE));

  return (
    <div className="space-y-5">
      <Segmented
        label="Filter by stage"
        options={[undefined, ...STAGES].map((stage) => ({
          key: stage ?? "all",
          href: dealsHref({ view: "list", stage }),
          label: stage ? `${STAGE_LABELS[stage]} (${totals[stage].count})` : "All",
          active: filters.stage === stage,
        }))}
      />

      {deals.length === 0 ? (
        <section className="rounded-xl border border-dashed border-line-strong p-8 text-center">
          <h2 className="text-lg font-semibold">No deals in this stage</h2>
          <Link href={dealsHref({ view: "list" })} className="mt-4 inline-flex items-center gap-1 font-medium text-accent">
            Show all deals
            <ArrowIcon />
          </Link>
        </section>
      ) : (
        <>
          <p className="text-sm text-muted" aria-live="polite">
            {plural(total, "deal")}
          </p>
          <ul className="divide-y divide-line overflow-hidden rounded-xl border border-line bg-surface">
            {deals.map((deal) => (
              <li key={deal.id} className="flex flex-col gap-2 p-4 transition-colors hover:bg-sunken sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/deals/${deal.id}`} className="break-words font-medium text-ink hover:text-accent hover:underline">
                      {deal.title}
                    </Link>
                    <StageBadge stage={deal.stage} />
                  </div>
                  <p className="truncate text-sm text-muted">
                    {[deal.contact.full_name, deal.service, deal.expected_close_date && `Close ${formatDateOnly(deal.expected_close_date)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="tabular shrink-0 font-semibold text-ink">{deal.value ? formatMoney(deal.value, deal.currency) : "—"}</span>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between text-sm">
              {filters.page > 1 ? (
                <Link href={dealsHref({ ...filters, page: filters.page - 1 })} className="font-medium text-accent">
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-muted">
                Page {filters.page} of {pages}
              </span>
              {filters.page < pages ? (
                <Link href={dealsHref({ ...filters, page: filters.page + 1 })} className="inline-flex items-center gap-1 font-medium text-accent">
                  Next
                  <ArrowIcon />
                </Link>
              ) : (
                <span />
              )}
            </nav>
          )}
        </>
      )}
    </div>
  );
}

/** The stage's total value, as added up by the database; one amount per currency. */
function stageValue(total: StageTotal) {
  const amounts = total.values.filter((v) => !/^0(\.0+)?$/.test(v.amount));
  return amounts.map((v) => formatMoney(v.amount, v.currency, { compact: true })).join(" + ");
}

function EmptyState() {
  return (
    <section className="rounded-xl border border-dashed border-line-strong bg-surface p-8 text-center">
      <h2 className="text-lg font-semibold">No deals yet</h2>
      <p className="mx-auto mt-2 max-w-prose text-muted">
        A deal is a piece of work you hope to win, like a website or an event. Add one to start tracking your pipeline.
      </p>
      <ButtonLink href="/deals/new" className="mt-4">
        <Plus aria-hidden="true" className="size-4" />
        Add your first deal
      </ButtonLink>
    </section>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-4" aria-busy="true" aria-label="Loading">
      <div className="grid grid-cols-2 gap-3 xl:grid-cols-4">
        {Array.from({ length: 4 }, (_, i) => (
          <div key={i} className="h-28 animate-pulse rounded-xl bg-sunken" />
        ))}
      </div>
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-56 animate-pulse rounded-xl bg-sunken" />
        ))}
      </div>
    </div>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
