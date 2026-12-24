import Link from "next/link";
import type { Deal } from "@/lib/deals/queries";
import { formatMoney } from "@/lib/format/money";

/** Deals and money sit in steady rectangles; people are round. */
export const DEAL_BOX = "rounded-xl border-[1.5px] border-line bg-surface";

/** What a deal is and what it is worth. Opens its page. */
export function DealLink({ deal, children }: { deal: Deal; children: React.ReactNode }) {
  return (
    <Link href={`/deals/${deal.id}`} className="flex min-h-14 items-center justify-between gap-3 rounded-[10.5px] px-4 py-2.5 -outline-offset-2 hover:bg-green-50">
      <span className="flex min-w-0 flex-col gap-0.5">
        <span className="look-name">{deal.title}</span>
        <span className="small num font-semibold text-ink-2 wrap-anywhere">{children}</span>
      </span>
      <span className="look-body num shrink-0 font-extrabold">{deal.value ? formatMoney(deal.value, deal.currency) : "Not priced yet"}</span>
    </Link>
  );
}
