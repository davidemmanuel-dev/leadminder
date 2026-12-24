import { CalendarDays } from "lucide-react";
import Link from "next/link";
import { initialsOf } from "@/components/ui/initials";
import { moveDeal } from "@/lib/deals/actions";
import type { Deal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { isOpenStage } from "@/lib/validation/deal";
import { MoveStageForm } from "./move-stage-form";

/** A deal on the pipeline board. */
export function DealCard({ deal, today }: { deal: Deal; today: string }) {
  const overdue = isOpenStage(deal.stage) && deal.expected_close_date !== null && deal.expected_close_date < today;

  return (
    <li className="space-y-3 rounded-xl border border-line bg-surface p-3.5 shadow-sm shadow-black/[0.03] transition-shadow hover:shadow-md">
      <div className="min-w-0">
        <Link href={`/deals/${deal.id}`} className="block break-words font-medium text-ink hover:text-accent hover:underline">
          {deal.title}
        </Link>
        <p className="mt-1.5 flex min-w-0 items-center gap-2 text-sm text-muted">
          <span aria-hidden="true" className="grid size-6 shrink-0 place-items-center rounded-full bg-sunken text-[10px] font-semibold text-ink-soft">
            {initialsOf(deal.contact.full_name)}
          </span>
          <span className="truncate">{deal.contact.full_name}</span>
        </p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <span className="tabular font-semibold text-ink">{deal.value ? formatMoney(deal.value, deal.currency) : "No value yet"}</span>
        {deal.expected_close_date && (
          <span className={`inline-flex items-center gap-1 ${overdue ? "font-medium text-warn" : "text-muted"}`}>
            <CalendarDays aria-hidden="true" className="size-3.5" />
            {overdue ? "Overdue · " : ""}
            {formatDateOnly(deal.expected_close_date)}
          </span>
        )}
      </div>
      {deal.stage === "lost" && deal.lost_reason && (
        <p className="break-words rounded-lg bg-red-500/10 px-2.5 py-1.5 text-sm text-danger">Lost: {deal.lost_reason}</p>
      )}
      <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} />
    </li>
  );
}
