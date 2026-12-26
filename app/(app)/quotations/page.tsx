import { ChipMenu } from "@/components/look/chip-menu";
import type { Metadata } from "next";
import { TIPS } from "@/lib/help/tips";
import Link from "next/link";
import { Suspense } from "react";
import { DeskHeader } from "@/components/desk/desk";
import { TopBar } from "@/components/look/top-bar";
import { QuotationList } from "@/components/quotations/quotation-parts";
import { QuotationFigures } from "@/components/desk/figures";
import { getFigures } from "@/lib/figures/queries";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { todayIn } from "@/lib/format/date";
import { listAllQuotations, QUOTATIONS_PAGE_SIZE } from "@/lib/quotations/queries";
import { QUOTATION_STATUSES, STATUS_LABELS, type QuotationStatus } from "@/lib/validation/quotation";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Quotations" };

const PAGE = "mx-auto max-w-[640px] px-4 sm:px-6 desk-page desk-pad";

export default function QuotationsPage({ searchParams }: PageProps<"/quotations">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/quotations" />
          <main id="content" className={`${PAGE} pt-3.5`}>
            <h1 className="look-title flex min-h-11 items-center">Quotations</h1>
            <ListSkeleton label="Loading your quotations" />
          </main>
        </>
      }
    >
      <QuotationsContent searchParams={searchParams} />
    </Suspense>
  );
}

async function QuotationsContent({ searchParams }: Pick<PageProps<"/quotations">, "searchParams">) {
  const { membership } = await requireWorkspace("/quotations");
  const { id: workspaceId, name: businessName, timezone, currency } = membership.workspace;
  const raw = (await searchParams).status;
  const chosen = (QUOTATION_STATUSES as readonly string[]).includes(String(raw)) ? (raw as QuotationStatus) : undefined;
  const today = todayIn(timezone);
  const [{ quotations, total }, figures] = await Promise.all([listAllQuotations(workspaceId, chosen, today), getFigures(workspaceId)]);

  return (
    <>
      <TopBar current="/quotations" business={businessName} />
      <main id="content" className={`${PAGE} animate-fade`}>
        <div className="page-top">
          <DeskHeader
            title="Quotations"
            tip={TIPS.quotations}
            description="Every quotation you've made, newest first. Start a new one from a deal or a client."
            actions={
              <Link href="/deals" className="pill hidden lg:inline-flex">
                <Icon name="deals" className="size-4" />
                Go to deals
              </Link>
            }
          />
          <QuotationFigures figures={figures} currency={currency} />
        </div>
        <div className="pt-3.5">
          <ChipMenu
            name="Status"
            items={[undefined, ...QUOTATION_STATUSES].map((status) => ({
              key: status ?? "all",
              href: status ? `/quotations?status=${status}` : "/quotations",
              current: chosen === status,
              label: status ? STATUS_LABELS[status] : "All",
            }))}
          />
        </div>
        <nav aria-label="Filter by status" className="chip-row desk-chips -mx-4 sm:-mx-6">
          {[undefined, ...QUOTATION_STATUSES].map((status) => (
            <Link
              key={status ?? "all"}
              href={status ? `/quotations?status=${status}` : "/quotations"}
              aria-current={chosen === status ? "page" : undefined}
              className="look-chip inline-flex items-center"
            >
              {status ? STATUS_LABELS[status] : "All"}
            </Link>
          ))}
        </nav>
        <p className="sr-only" aria-live="polite">
          {total} {total === 1 ? "quotation" : "quotations"}
        </p>
        {quotations.length === 0 ? (
          <section data-empty className="flex flex-col items-start gap-2 pt-4">
            <h2 className="look-name">{chosen ? `No ${STATUS_LABELS[chosen].toLowerCase()} quotations.` : "No quotations yet."}</h2>
            <p className="look-body text-ink-2">
              {chosen ? "Try another status." : "Open a deal or a client and tap New quotation. It shows up here."}
            </p>
            <Link href={chosen ? "/quotations" : "/deals"} className="pill pill-main mt-2">
              {chosen ? "Show all quotations" : "Go to deals"}
            </Link>
          </section>
        ) : (
          <div className="pt-2 lg:rounded-card lg:border lg:border-line lg:bg-surface lg:px-6 lg:py-1.5">
            <QuotationList quotations={quotations} today={today} showClient />
            {total > QUOTATIONS_PAGE_SIZE && (
              <p className="small pt-3 text-ink-2">
                Showing the newest {QUOTATIONS_PAGE_SIZE} of {total}. Choose a status to narrow them down.
              </p>
            )}
          </div>
        )}
      </main>
    </>
  );
}
