import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { PayForm } from "@/components/quotations/pay-form";
import { formatMoney } from "@/lib/format/money";
import { PRIVATE_PAGE } from "@/lib/seo";
import { createClient } from "@/lib/supabase/server";
import { quotationNumber } from "@/lib/validation/quotation";

// A private link a business sends to one customer; kept out of search engines.
export const metadata: Metadata = { ...PRIVATE_PAGE, title: "Pay" };

const PAGE = "mx-auto w-full max-w-[560px] px-4 pt-10 pb-16 sm:px-6";

const pageRow = z.object({
  business: z.string(),
  number: z.number(),
  title: z.string(),
  client: z.string(),
  client_email: z.string().nullable(),
  currency: z.string(),
  subtotal: z.string(),
  discount_amount: z.string(),
  tax_name: z.string(),
  tax_rate: z.string(),
  tax_amount: z.string(),
  total: z.string(),
  paid_at: z.string().nullable(),
  payment_reference: z.string().nullable(),
  can_pay: z.boolean(),
  items: z.array(z.object({ description: z.string(), quantity: z.string(), unit_price: z.string(), line_total: z.string() })),
});

export default function PayPage({ params, searchParams }: PageProps<"/pay/[token]">) {
  return (
    <main id="content" className={PAGE}>
      <Suspense fallback={<p className="look-body text-ink-2">Loading…</p>}>
        <PayContent params={params} searchParams={searchParams} />
      </Suspense>
      <p className="small pt-10 text-center text-ink-2">
        Made with{" "}
        <Link href="/" className="font-semibold underline">
          LeadMinder
        </Link>
      </p>
    </main>
  );
}

async function PayContent({ params, searchParams }: Pick<PageProps<"/pay/[token]">, "params" | "searchParams">) {
  const [{ token }, { paid: back }] = await Promise.all([params, searchParams]);
  const supabase = await createClient();
  const { data } = /^[0-9a-f]{40}$/.test(token) ? await supabase.rpc("quotation_pay_page", { token }) : { data: null };
  const parsed = pageRow.safeParse(data);
  if (!parsed.success) {
    return (
      <div className="text-center">
        <h1 className="look-title">This payment link isn&apos;t right</h1>
        <p className="look-body pt-2 text-ink-2">Please ask the business to send it again.</p>
      </div>
    );
  }
  const q = parsed.data;
  const money = (amount: string) => formatMoney(amount, q.currency);
  const paidOn = q.paid_at ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "long", year: "numeric", hour: "numeric", minute: "2-digit", timeZone: "Africa/Lagos" }).format(new Date(q.paid_at)) : null;

  return (
    <>
      <div className="pb-6 text-center">
        <p className="small font-bold text-ink-2">{q.paid_at ? "Receipt" : "Quotation"} from</p>
        <h1 className="look-title text-balance">{q.business}</h1>
        <p className="look-body pt-1 text-ink-2">
          {quotationNumber(q.number)} · {q.title} · for {q.client}
        </p>
      </div>

      <section aria-label="What you're paying for" className="rounded-[20px] border border-line bg-surface p-5">
        <ul className="flex flex-col gap-3">
          {q.items.map((item, index) => (
            <li key={index} className="flex items-start justify-between gap-3">
              <span className="min-w-0">
                <span className="block font-semibold">{item.description}</span>
                <span className="small num text-ink-2">
                  {Number(item.quantity)} × {money(item.unit_price)}
                </span>
              </span>
              <span className="num shrink-0">{money(item.line_total)}</span>
            </li>
          ))}
        </ul>
        <dl className="mt-4 flex flex-col gap-1.5 border-t border-line pt-4">
          {q.subtotal !== q.total && <Row label="Subtotal" value={money(q.subtotal)} />}
          {Number(q.discount_amount) > 0 && <Row label="Discount" value={`− ${money(q.discount_amount)}`} />}
          {Number(q.tax_amount) > 0 && <Row label={`${q.tax_name} (${Number(q.tax_rate)}%)`} value={money(q.tax_amount)} />}
          <div className="flex items-baseline justify-between gap-3 pt-1">
            <dt className="look-name">Total</dt>
            <dd className="look-headline num">{money(q.total)}</dd>
          </div>
        </dl>
      </section>

      <div className="mt-6">
        {q.paid_at ? (
          <div role="status" className="rounded-[20px] bg-soft p-5 text-center">
            <p className="look-headline">Paid. Thank you!</p>
            <p className="look-body pt-1 text-ink-2">Paid on {paidOn}. Reference {q.payment_reference}. Paystack has also emailed you a receipt.</p>
          </div>
        ) : back ? (
          <div role="status" className="rounded-[20px] bg-soft p-5 text-center">
            <p className="look-name">We&apos;re confirming your payment</p>
            <p className="look-body pt-1 text-ink-2">It can take a minute. Refresh this page to see your receipt.</p>
          </div>
        ) : q.can_pay ? (
          <PayForm token={token} email={q.client_email} amount={money(q.total)} />
        ) : (
          <p className="look-body text-center text-ink-2">This quotation can&apos;t be paid online. Please contact {q.business}.</p>
        )}
      </div>
    </>
  );
}

function Row({ label, value }: { label: string; value: string }) {
  return (
    <div className="flex items-baseline justify-between gap-3">
      <dt className="text-ink-2">{label}</dt>
      <dd className="num">{value}</dd>
    </div>
  );
}
