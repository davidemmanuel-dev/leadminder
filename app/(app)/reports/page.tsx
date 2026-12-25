import type { Metadata } from "next";
import { FeatureLocked } from "@/components/plans/feature-locked";
import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import Link from "next/link";
import { Suspense } from "react";
import { DeskHeader, StatCard } from "@/components/desk/desk";
import { TopBar } from "@/components/look/top-bar";
import { BarList, ColumnChart } from "@/components/reports/charts";
import { BackLink } from "@/components/ui/back-link";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { formatMoney } from "@/lib/format/money";
import { TIPS } from "@/lib/help/tips";
import { BEFORE_LABELS, isPeriod, monthLabel, PERIOD_LABELS, PERIODS, trend, winRate, type Period } from "@/lib/reports/periods";
import { getReport, type Report } from "@/lib/reports/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Reports" };

const PAGE = "mx-auto max-w-[960px] px-4 pt-2 pb-10 sm:px-6";
const ARROWS = { up: "↑", down: "↓", same: "=" } as const;

export default function ReportsPage({ searchParams }: PageProps<"/reports">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <h1 className="look-title flex min-h-11 items-center">Reports</h1>
            <ListSkeleton label="Loading your reports" />
          </main>
        </>
      }
    >
      <Reports searchParams={searchParams} />
    </Suspense>
  );
}

async function Reports({ searchParams }: Pick<PageProps<"/reports">, "searchParams">) {
  const { membership } = await requireWorkspace("/reports");
  const { id, name, currency } = membership.workspace;
  const { period: asked } = await searchParams;
  const period: Period = isPeriod(asked) ? asked : "this_month";
  if (!hasFeature(await getTier(id), "reports")) {
    return (
      <>
        <TopBar current="/more" business={name} />
        <main id="content" className={PAGE}>
          <div className="lg:hidden">
            <BackLink href="/business">Business</BackLink>
          </div>
          <DeskHeader title="Reports" tip={TIPS.reports} description={name} />
          <FeatureLocked feature="reports" title="See how your business is doing">
            Money won each month compared with the month before, how many deals you win, new clients and where they come from.
          </FeatureLocked>
        </main>
      </>
    );
  }
  const report = await getReport(id, period);
  const dates = new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  const range = `${dates.format(Date.parse(report.starts))} to ${dates.format(Date.parse(report.ends))}`;
  const rate = winRate(report.won_count, report.lost_count);
  const before = BEFORE_LABELS[period];

  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <div className="lg:hidden">
          <BackLink href="/business">Business</BackLink>
        </div>
        <DeskHeader title="Reports" tip={TIPS.reports} description={`${range} · ${name}`} />

        <nav aria-label="Period" className="segments mt-2 mb-6 grid-flow-row grid-cols-2 sm:grid-flow-col sm:grid-cols-none">
          {PERIODS.map((value) => (
            <Link key={value} href={value === "this_month" ? "/reports" : `/reports?period=${value}`} aria-current={value === period ? "page" : undefined} className="segment">
              {PERIOD_LABELS[value]}
            </Link>
          ))}
        </nav>

        <div className="grid grid-cols-1 gap-3 sm:grid-cols-2 lg:grid-cols-4">
          <StatCard main label="Money won" value={moneyText(report.won, currency)} hint={moneyHint(report, before, currency)} icon={<Icon name="won" className="size-4" />} />
          <StatCard
            label="Deals won"
            value={report.won_count}
            hint={rate === null ? "None won or lost yet" : `${report.lost_count} lost · ${rate}% won`}
            icon={<Icon name="deals" className="size-4" />}
          />
          <StatCard
            label="New clients"
            value={report.new_clients}
            hint={`${ARROWS[trend(report.new_clients, report.new_clients_before)]} ${report.new_clients_before} ${before}`}
            icon={<Icon name="clients" className="size-4" />}
          />
          <StatCard
            label="Follow-ups done"
            value={report.follow_ups_done}
            hint={report.follow_ups_done === 0 ? "None done yet" : report.follow_ups_late === 0 ? "All on time" : `${report.follow_ups_late} done late`}
            icon={<Icon name="tick" className="size-4" />}
          />
        </div>

        <div className="mt-6 grid gap-4 lg:grid-cols-2">
          <section aria-labelledby="by-month" className="rounded-[20px] border border-line bg-surface p-5">
            <h2 id="by-month" className="look-name pb-4">New clients each month</h2>
            <ColumnChart
              title="New clients each month"
              bars={report.clients_by_month.map((row, index, all) => ({ label: monthLabel(row.month), value: row.count, current: index === all.length - 1 }))}
            />
          </section>
          <section aria-labelledby="sources" className="rounded-[20px] border border-line bg-surface p-5">
            <h2 id="sources" className="look-name pb-4">Where new clients come from</h2>
            {report.sources.length === 0 ? (
              <p className="look-body text-ink-2">No new clients in this period yet.</p>
            ) : (
              <BarList title="Where new clients come from" valueLabel="New clients" bars={report.sources.map((row) => ({ label: row.source || "Not given", value: row.count }))} />
            )}
          </section>
        </div>
        <p className="small px-1 pt-5 text-ink-2">Money won counts deals marked Won in this period, at the amount on the deal.</p>
      </main>
    </>
  );
}

function moneyText(rows: Report["won"], fallback: string) {
  return rows.length ? rows.map((row) => formatMoney(row.total, row.currency)).join(" + ") : formatMoney("0", fallback);
}

/** Compared with the period before, when both are in one currency; otherwise just the earlier amount. */
function moneyHint(report: Report, before: string, fallback: string) {
  const [now] = report.won;
  const [then] = report.won_before;
  const one = report.won.length <= 1 && report.won_before.length <= 1 && (!now || !then || now.currency === then.currency);
  if (!one) return `${moneyText(report.won_before, fallback)} ${before}`;
  return `${ARROWS[trend(now?.total ?? "0", then?.total ?? "0")]} ${moneyText(report.won_before, now?.currency ?? fallback)} ${before}`;
}
