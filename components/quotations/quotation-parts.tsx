import Link from "next/link";
import { Icon } from "@/components/ui/icon";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import type { Quotation, QuotationSummary } from "@/lib/quotations/queries";
import { plainNumber, quotationNumber, shownStatus, STATUS_LABELS, type QuotationStatus } from "@/lib/validation/quotation";

const STATUS_LOOK: Record<QuotationStatus, string> = {
  draft: "bg-soft text-ink-2",
  sent: "bg-green-100 text-green-900",
  accepted: "bg-green-700 text-on-green",
  rejected: "bg-clay-100 text-clay-900",
  expired: "bg-gold-100 text-gold-900",
};

/** Draft, Sent, Accepted, Rejected or Expired, always in words. */
export function StatusPill({ status }: { status: QuotationStatus }) {
  return <span className={`label ${STATUS_LOOK[status]}`}>{STATUS_LABELS[status]}</span>;
}

/** Subtotal, discount, tax and total, exactly as the database worked them out. */
export function Totals({ quotation }: { quotation: Quotation }) {
  const money = (amount: string) => formatMoney(amount, quotation.currency);
  const discount =
    quotation.discount_type === "percent" ? `Discount (${plainNumber(quotation.discount_value)}%)` : "Discount";
  const rows = [
    { label: "Subtotal", value: money(quotation.subtotal), show: true },
    { label: discount, value: `− ${money(quotation.discount_amount)}`, show: quotation.discount_amount !== "0.00" },
    { label: `${quotation.tax_name} (${plainNumber(quotation.tax_rate)}%)`, value: money(quotation.tax_amount), show: quotation.tax_rate !== "0.00" },
  ];
  return (
    <dl className="flex flex-col gap-1.5">
      {rows
        .filter((row) => row.show)
        .map((row) => (
          <div key={row.label} className="look-body flex justify-between gap-4">
            <dt className="text-ink-2">{row.label}</dt>
            <dd className="num font-bold">{row.value}</dd>
          </div>
        ))}
      <div className="flex items-baseline justify-between gap-4 border-t border-line pt-2">
        <dt className="look-name">Total</dt>
        <dd className="look-headline num">{money(quotation.total)}</dd>
      </div>
    </dl>
  );
}

/** A deal's or client's quotations: number, title, status and total. */
export function QuotationList({ quotations, today, showClient = false }: { quotations: QuotationSummary[]; today: string; showClient?: boolean }) {
  return (
    <ul className="-mx-4 sm:-mx-6">
      {quotations.map((q) => (
        <li key={q.id}>
          <Link href={`/quotations/${q.id}`} className="flex items-center gap-3 px-4 py-2.5 -outline-offset-2 hover:bg-green-50 sm:rounded-card sm:px-6">
            <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-soft text-ink-2">
              <Icon name="quote" className="size-5" />
            </span>
            <span className="min-w-0 flex-1">
              <span className="look-name block wrap-anywhere">
                {quotationNumber(q.number)} · {q.title}
              </span>
              <span className="small num flex flex-wrap items-center gap-2 text-ink-2">
                <StatusPill status={shownStatus(q.status, q.valid_until, today)} />
                {showClient ? q.contact.full_name : formatDateOnly(q.issue_date)}
              </span>
            </span>
            <span className="look-name num shrink-0">{formatMoney(q.total, q.currency)}</span>
          </Link>
        </li>
      ))}
    </ul>
  );
}
