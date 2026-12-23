import Link from "next/link";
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
    <li className="space-y-3 rounded-lg border border-line bg-surface p-3">
      <div className="min-w-0">
        <Link href={`/deals/${deal.id}`} className="block break-words font-medium text-ink hover:text-accent hover:underline">
          {deal.title}
        </Link>
        <p className="truncate text-sm text-muted">{deal.contact.full_name}</p>
      </div>
      <div className="flex flex-wrap items-center justify-between gap-x-3 gap-y-1 text-sm">
        <span className="font-medium text-ink">{deal.value ? formatMoney(deal.value, deal.currency) : "No value yet"}</span>
        {deal.expected_close_date && (
          <span className={overdue ? "text-warn" : "text-muted"}>
            {overdue ? "Was due " : "Close "}
            {formatDateOnly(deal.expected_close_date)}
          </span>
        )}
      </div>
      {deal.stage === "lost" && deal.lost_reason && <p className="break-words text-sm text-muted">Lost: {deal.lost_reason}</p>}
      <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} />
    </li>
  );
}
