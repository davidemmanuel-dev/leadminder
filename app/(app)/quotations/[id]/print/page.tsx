import type { Metadata } from "next";
import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { PrintButton } from "@/components/quotations/print-button";
import { formatDateOnly } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { initials } from "@/lib/format/name";
import { getQuotation } from "@/lib/quotations/queries";
import { plainNumber, quotationNumber } from "@/lib/validation/quotation";
import { getBusiness, logoUrl } from "@/lib/workspace/business";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Quotation preview" };

export default function PrintPage({ params }: PageProps<"/quotations/[id]/print">) {
  return (
    <Suspense
      fallback={
        <main id="content" className="mx-auto max-w-[760px] px-4 pt-6">
          <ListSkeleton label="Loading the preview" />
        </main>
      }
    >
      <Preview params={params} />
    </Suspense>
  );
}

async function Preview({ params }: Pick<PageProps<"/quotations/[id]/print">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/quotations/${id}/print`);
  const [quotation, business, tier] = await Promise.all([getQuotation(membership.workspace.id, id), getBusiness(membership.workspace.id), getTier(membership.workspace.id)]);
  if (!quotation) notFound();
  // Your logo on quotations is on Max; the business name shows on every plan.
  const logo = hasFeature(tier, "quote_logo") ? await logoUrl(business.logo_path) : null;
  const money = (amount: string) => formatMoney(amount, quotation.currency);

  return (
    <main id="content" className="quote-page mx-auto max-w-[760px] px-4 pt-3 pb-10 sm:px-6">
      <div className="no-print flex flex-wrap items-center justify-between gap-3 pb-4">
        <BackLink href={`/quotations/${quotation.id}`}>Back to the quotation</BackLink>
        <div className="w-full sm:w-auto">
          <PrintButton />
        </div>
      </div>

      {/* The paper: always black on white, like a printed page, in light and dark. */}
      <article aria-label={`${quotationNumber(quotation.number)} for ${quotation.contact.full_name}`} className="quote-sheet">
        <header className="flex flex-wrap items-start justify-between gap-6">
          <div className="flex items-center gap-3">
            {logo ? (
              // eslint-disable-next-line @next/next/no-img-element -- a short-lived private link, not a static image
              <img src={logo} alt={`${business.name} logo`} className="size-16 object-contain" />
            ) : (
              <span aria-hidden="true" className="quote-initials">{initials(business.name)}</span>
            )}
            <div>
              <p className="quote-business">{business.name}</p>
              {[business.address, business.phone, business.email].filter(Boolean).map((line) => (
                <p key={line} className="quote-muted whitespace-pre-line">
                  {line}
                </p>
              ))}
            </div>
          </div>
          <div className="sm:text-right">
            <p className="quote-title">Quotation</p>
            <p className="quote-strong num">{quotationNumber(quotation.number)}</p>
            <p className="quote-muted num">Date: {formatDateOnly(quotation.issue_date)}</p>
            {quotation.valid_until && <p className="quote-muted num">Valid until: {formatDateOnly(quotation.valid_until)}</p>}
          </div>
        </header>

        <section className="pt-8">
          <p className="quote-label">For</p>
          <p className="quote-strong">{quotation.contact.full_name}</p>
          {[quotation.contact.company_name, quotation.contact.phone, quotation.contact.email].filter(Boolean).map((line) => (
            <p key={line} className="quote-muted">
              {line}
            </p>
          ))}
          <p className="quote-strong pt-4">{quotation.title}</p>
        </section>

        <table className="quote-table">
          <thead>
            <tr>
              <th scope="col">Item</th>
              <th scope="col" className="num">Qty</th>
              <th scope="col" className="num">Price</th>
              <th scope="col" className="num">Amount</th>
            </tr>
          </thead>
          <tbody>
            {quotation.items.map((item) => (
              <tr key={item.id}>
                <td className="whitespace-pre-line">{item.description}</td>
                <td className="num">{plainNumber(item.quantity)}</td>
                <td className="num">{money(item.unit_price)}</td>
                <td className="num">{money(item.line_total)}</td>
              </tr>
            ))}
          </tbody>
        </table>

        <dl className="quote-totals">
          <div>
            <dt>Subtotal</dt>
            <dd className="num">{money(quotation.subtotal)}</dd>
          </div>
          {quotation.discount_amount !== "0.00" && (
            <div>
              <dt>Discount{quotation.discount_type === "percent" && ` (${plainNumber(quotation.discount_value)}%)`}</dt>
              <dd className="num">− {money(quotation.discount_amount)}</dd>
            </div>
          )}
          {quotation.tax_rate !== "0.00" && (
            <div>
              <dt>
                {quotation.tax_name} ({plainNumber(quotation.tax_rate)}%)
              </dt>
              <dd className="num">{money(quotation.tax_amount)}</dd>
            </div>
          )}
          <div className="quote-total">
            <dt>Total</dt>
            <dd className="num">{money(quotation.total)}</dd>
          </div>
        </dl>

        {quotation.notes && (
          <section className="pt-8">
            <p className="quote-label">Notes</p>
            <p className="quote-muted whitespace-pre-line">{quotation.notes}</p>
          </section>
        )}
      </article>
    </main>
  );
}
