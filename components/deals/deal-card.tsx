import { DEAL_BOX, DealLink } from "@/components/deals/deal-link";
import { moveDeal } from "@/lib/deals/actions";
import type { Deal } from "@/lib/deals/queries";
import { formatDateOnly } from "@/lib/format/date";
import { isOpenStage } from "@/lib/validation/deal";
import { MoveStageForm } from "./move-stage-form";

/** A deal in its stage. "Move" opens the stage picker without leaving the list. */
export function DealCard({ deal, today }: { deal: Deal; today: string }) {
  const overdue = isOpenStage(deal.stage) && deal.expected_close_date !== null && deal.expected_close_date < today;
  return (
    <li className={DEAL_BOX}>
      <DealLink deal={deal}>
        {deal.contact.full_name}
        {deal.expected_close_date && (
          <span className={overdue ? "text-warn-600" : ""}>
            {overdue ? " · Late, was due " : " · Close "}
            {formatDateOnly(deal.expected_close_date)}
          </span>
        )}
        {deal.stage === "lost" && deal.lost_reason && <span className="block">Lost: {deal.lost_reason}</span>}
      </DealLink>
      <details className="-mt-2 px-4">
        <summary
          aria-label={`Move to another stage: ${deal.title}`}
          className="inline-flex min-h-11 min-w-11 cursor-pointer list-none items-center text-sm font-bold text-accent-500 hover:text-accent-700 [&::-webkit-details-marker]:hidden"
        >
          Move
        </summary>
        <div className="pt-1 pb-4">
          <MoveStageForm action={moveDeal} dealId={deal.id} dealTitle={deal.title} stage={deal.stage} />
        </div>
      </details>
    </li>
  );
}
