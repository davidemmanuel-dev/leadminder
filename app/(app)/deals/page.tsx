import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { DealCard } from "@/components/deals/deal-card";
import { StageBadge } from "@/components/deals/stage-badge";
import { FormAlert } from "@/components/ui/form-alert";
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
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <h1 className="text-3xl font-semibold">Deals</h1>
        <Link
          href="/deals/new"
          className="rounded-lg bg-violet-600 px-4 py-2.5 font-semibold text-white hover:bg-violet-500 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-violet-400"
        >
          Add deal
        </Link>
      </div>
      <Suspense fallback={<BoardSkeleton />}>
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

  return (
    <div className="space-y-5">
      {first(raw.deleted) && <FormAlert tone="success">The deal was deleted.</FormAlert>}

      {totalDeals > 0 && (
        <section aria-label="Open pipeline" className="rounded-xl border border-slate-800 p-4">
          <p className="text-sm text-slate-400">Open pipeline</p>
          <p className="mt-1 text-2xl font-semibold">
            {open.length ? open.map((row) => formatMoney(row.total_value, row.currency)).join(" + ") : formatMoney("0", membership.workspace.currency)}
          </p>
          <p className="text-sm text-slate-400">
            {openCount} open {openCount === 1 ? "deal" : "deals"} · {totals.won.count} won · {totals.lost.count} lost
          </p>
        </section>
      )}

      <nav aria-label="View" className="flex gap-2">
        {(["board", "list"] as const).map((view) => {
          const active = filters.view === view;
          return (
            <Link
              key={view}
              href={dealsHref({ view })}
              aria-current={active ? "page" : undefined}
              className={`rounded-lg border px-3 py-1.5 text-sm ${
                active ? "border-violet-400 bg-violet-500/20 text-violet-100" : "border-slate-700 text-slate-300 hover:bg-slate-900"
              }`}
            >
              {view === "board" ? "Board" : "List"}
            </Link>
          );
        })}
      </nav>

      {totalDeals === 0 ? (
        <EmptyState />
      ) : filters.view === "board" ? (
        <Board workspaceId={workspaceId} totals={totals} today={todayIn(membership.workspace.timezone)} />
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
      <p className="hidden text-sm text-slate-400 lg:block">Scroll sideways to see every stage.</p>
      {/* `relative` keeps the cards' hidden labels inside the scrolling area, so the page itself never scrolls sideways. */}
      <div role="region" aria-label="Pipeline board" tabIndex={0} className="relative -mx-6 overflow-x-auto px-6 pb-2 focus-visible:outline-2 focus-visible:outline-violet-400">
        <div className="grid gap-4 lg:flex lg:w-max">
          {STAGES.map((stage) => {
            const stageDeals = deals.filter((d) => d.stage === stage);
            const total = totals[stage];
            const headingId = `stage-${stage}`;
            return (
              <section key={stage} aria-labelledby={headingId} className="rounded-xl border border-slate-800 bg-slate-950 p-3 lg:w-72 lg:shrink-0">
                <div className="mb-3 flex items-baseline justify-between gap-2">
                  <h2 id={headingId} className="font-semibold">
                    {STAGE_LABELS[stage]} <span className="font-normal text-slate-400">({total.count})</span>
                  </h2>
                  <span className="text-right text-sm text-slate-400">{stageValue(total)}</span>
                </div>
                {stageDeals.length === 0 ? (
                  <p className="rounded-lg border border-dashed border-slate-800 p-3 text-center text-sm text-slate-500">No deals</p>
                ) : (
                  <ul className="space-y-3">
                    {stageDeals.map((deal) => (
                      <DealCard key={deal.id} deal={deal} today={today} />
                    ))}
                  </ul>
                )}
                {(stage === "won" || stage === "lost") && total.count > BOARD_CLOSED_LIMIT && (
                  <Link href={dealsHref({ view: "list", stage })} className="mt-3 block text-sm text-violet-300 hover:text-violet-200">
                    See all {total.count} {STAGE_LABELS[stage].toLowerCase()} deals →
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
      <nav aria-label="Filter by stage" className="flex flex-wrap gap-2">
        {[undefined, ...STAGES].map((stage) => {
          const active = filters.stage === stage;
          return (
            <Link
              key={stage ?? "all"}
              href={dealsHref({ view: "list", stage })}
              aria-current={active ? "page" : undefined}
              className={`rounded-full border px-3 py-1 text-sm ${
                active ? "border-violet-400 bg-violet-500/20 text-violet-100" : "border-slate-700 text-slate-300 hover:bg-slate-900"
              }`}
            >
              {stage ? `${STAGE_LABELS[stage]} (${totals[stage].count})` : "All"}
            </Link>
          );
        })}
      </nav>

      {deals.length === 0 ? (
        <section className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
          <h2 className="text-lg font-semibold">No deals in this stage</h2>
          <Link href={dealsHref({ view: "list" })} className="mt-4 inline-block font-medium text-violet-300 hover:text-violet-200">
            Show all deals
          </Link>
        </section>
      ) : (
        <>
          <p className="text-sm text-slate-400" aria-live="polite">
            {total} {total === 1 ? "deal" : "deals"}
          </p>
          <ul className="divide-y divide-slate-800 rounded-xl border border-slate-800">
            {deals.map((deal) => (
              <li key={deal.id} className="flex flex-col gap-2 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <div className="flex flex-wrap items-center gap-2">
                    <Link href={`/deals/${deal.id}`} className="break-words font-medium text-white hover:text-violet-200 hover:underline">
                      {deal.title}
                    </Link>
                    <StageBadge stage={deal.stage} />
                  </div>
                  <p className="truncate text-sm text-slate-400">
                    {[deal.contact.full_name, deal.service, deal.expected_close_date && `Close ${formatDateOnly(deal.expected_close_date)}`]
                      .filter(Boolean)
                      .join(" · ")}
                  </p>
                </div>
                <span className="shrink-0 font-medium text-slate-100">{deal.value ? formatMoney(deal.value, deal.currency) : "—"}</span>
              </li>
            ))}
          </ul>
          {pages > 1 && (
            <nav aria-label="Pages" className="flex items-center justify-between text-sm">
              {filters.page > 1 ? (
                <Link href={dealsHref({ ...filters, page: filters.page - 1 })} className="text-violet-300 hover:text-violet-200">
                  ← Previous
                </Link>
              ) : (
                <span />
              )}
              <span className="text-slate-400">
                Page {filters.page} of {pages}
              </span>
              {filters.page < pages ? (
                <Link href={dealsHref({ ...filters, page: filters.page + 1 })} className="text-violet-300 hover:text-violet-200">
                  Next →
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
  const amounts = total.values.filter((v) => v.amount !== "0");
  return amounts.map((v) => formatMoney(v.amount, v.currency, { compact: true })).join(" + ");
}

function EmptyState() {
  return (
    <section className="rounded-xl border border-dashed border-slate-700 p-8 text-center">
      <h2 className="text-lg font-semibold">No deals yet</h2>
      <p className="mx-auto mt-2 max-w-prose text-slate-400">
        A deal is a piece of work you hope to win, like a website or an event. Add one to start tracking your pipeline.
      </p>
      <Link href="/deals/new" className="mt-4 inline-block rounded-lg bg-violet-600 px-4 py-2.5 font-semibold text-white hover:bg-violet-500">
        Add your first deal
      </Link>
    </section>
  );
}

function BoardSkeleton() {
  return (
    <div className="space-y-3" aria-busy="true" aria-label="Loading">
      <div className="h-24 rounded-xl bg-slate-900" />
      <div className="grid gap-4 lg:grid-cols-3">
        {Array.from({ length: 3 }, (_, i) => (
          <div key={i} className="h-48 rounded-xl bg-slate-900" />
        ))}
      </div>
    </div>
  );
}

function first(value: string | string[] | undefined) {
  return Array.isArray(value) ? value[0] : value;
}
