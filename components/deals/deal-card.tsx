import Link from "next/link";
import { moveDeal } from "@/lib/deals/actions";
import type { Deal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { isOpenStage } from "@/lib/validation/deal";
import { MoveStageForm } from "./move-stage-form";

/** A deal in its stage. "Move" opens the stage picker without leaving the list. */
export function DealCard({ deal, today }: { deal: Deal; today: string }) {
  const overdue = isOpenStage(deal.stage) && deal.expected_close_date !== null && deal.expected_close_date < today;
  return (
    <li className="py-1">
      <Link href={`/deals/${deal.id}`} className="press flex min-h-14 items-center justify-between gap-3 rounded-xl py-1.5">
        <span className="flex min-w-0 flex-col">
          <span className="font-semibold wrap-anywhere">{deal.title}</span>
          <span className="small num text-ink-2 wrap-anywhere">
            {deal.contact.full_name}
            {deal.expected_close_date && (
              <span className={overdue ? "font-bold text-warn-600" : ""}>
                {overdue ? " · Late, was due " : " · Close "}
                {formatDateOnly(deal.expected_close_date)}
              </span>
            )}
          </span>
          {deal.stage === "lost" && deal.lost_reason && <span className="small text-ink-2 wrap-anywhere">Lost: {deal.lost_reason}</span>}
        </span>
        <span className="num shrink-0 text-[15px] font-bold">{deal.value ? formatMoney(deal.value, deal.currency) : "Not priced yet"}</span>
      </Link>
      <details>
        <summary aria-label={`Change the stage of ${deal.title}`} className="small inline-flex min-h-11 list-none items-center font-bold text-accent-500 [&::-webkit-details-marker]:hidden">
          Move
        </summary>
        <div className="card mb-2">
          <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} />
        </div>
      </details>
    </li>
  );
}
