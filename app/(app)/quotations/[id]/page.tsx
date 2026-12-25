import type { Metadata } from "next";
import { PayNow } from "@/components/quotations/pay-now";
import { callingCodeForCurrency, whatsAppLink } from "@/lib/contacts/links";
import { getPayoutAccount } from "@/lib/payouts/queries";
import { getTier } from "@/lib/plans/queries";
import { LIVE_SITE } from "@/lib/site";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { MoveTo } from "@/components/deals/move-deal";
import { Page } from "@/components/look/page";
import { Section } from "@/components/look/section";
import { PhoneFold } from "@/components/ui/phone-fold";
import { DetailsForm, ItemForm, ItemRow } from "@/components/quotations/quotation-forms";
import { StatusPill, Totals } from "@/components/quotations/quotation-parts";
import { ActionButton } from "@/components/ui/action-button";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ArrivalToast } from "@/components/ui/toast";
import { formatDateOnly, todayIn } from "@/lib/format/date";
import { formatMoney } from "@/lib/format/money";
import { deleteQuotation, removeItem, setQuotationStatus } from "@/lib/quotations/actions";
import { getQuotation } from "@/lib/quotations/queries";
import { listPriceItems } from "@/lib/price-list/queries";
import { PriceListPicker } from "@/components/quotations/price-list-picker";
import { isOpenStage, STAGES, type Stage } from "@/lib/validation/deal";
import { isFinal, quotationNumber, shownStatus } from "@/lib/validation/quotation";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Quotation" };

export default function QuotationPage({ params, searchParams }: PageProps<"/quotations/[id]">) {
  return (
    <Suspense
      fallback={
        <Page current="/quotations" title="Quotation">
          <ListSkeleton label="Loading this quotation" />
        </Page>
      }
    >
      <QuotationContent params={params} searchParams={searchParams} />
    </Suspense>
  );
}

async function QuotationContent({ params, searchParams }: Pick<PageProps<"/quotations/[id]">, "params" | "searchParams">) {
  const { id } = await params;
  const { saved } = await searchParams;
  const { membership } = await requireWorkspace(`/quotations/${id}`);
  const { id: workspaceId, name: businessName, timezone } = membership.workspace;
  const [quotation, priceItems, tier, payout] = await Promise.all([getQuotation(workspaceId, id), listPriceItems(workspaceId), getTier(workspaceId), getPayoutAccount(workspaceId)]);
  if (!quotation) notFound();

  const today = todayIn(timezone);
  const status = shownStatus(quotation.status, quotation.valid_until, today);
  const locked = isFinal(quotation.status);
  const money = (amount: string) => formatMoney(amount, quotation.currency);
  const back = quotation.deal ? { href: `/deals/${quotation.deal.id}`, label: quotation.deal.title } : { href: `/contacts/${quotation.contact.id}`, label: quotation.contact.full_name };
  const deal = quotation.deal;
  const dealStage = deal && (STAGES as readonly string[]).includes(deal.stage) ? (deal.stage as Stage) : null;
  const statusButton = (to: string, label: string, main = false) => (
    <ActionButton action={setQuotationStatus} fields={{ quotationId: quotation.id, status: to }} pendingLabel="Saving…" tone={main ? "main" : "neutral"}>
      {label}
    </ActionButton>
  );

  return (
    <Page current="/quotations" back={back} business={businessName} title={`${quotationNumber(quotation.number)} · ${quotation.title}`}>
      {saved === "created" && <ArrivalToast params={["saved"]} text="Quotation started. Add what you're offering." />}
      <div className="flex flex-wrap items-center gap-2">
        <StatusPill status={status} />
        <p className="small num text-ink-2">
          For {quotation.contact.full_name} · {formatDateOnly(quotation.issue_date)}
          {quotation.valid_until && ` · valid until ${formatDateOnly(quotation.valid_until)}`}
        </p>
      </div>

      <section aria-label="Total" className="mt-4 rounded-[20px] border-[1.5px] border-line bg-surface p-4">
        <Totals quotation={quotation} />
        <div className="flex flex-wrap gap-2 pt-4">
          <Link href={`/quotations/${quotation.id}/print`} className={`pill pill-wide ${quotation.status === "draft" ? "" : "pill-main"}`}>
            <Icon name="print" className="size-4" />
            Preview and print
          </Link>
        </div>
      </section>

      {hasFeature(tier, "pay_now") && quotation.currency === "NGN" && (
        <Section id="pay-now" title="Pay now">
          <PayNow
            quotationId={quotation.id}
            clientName={quotation.contact.full_name}
            total={money(quotation.total)}
            whatsApp={quotation.contact.phone ? whatsAppLink(quotation.contact.phone, callingCodeForCurrency(quotation.currency)) : null}
            hasPayout={Boolean(payout)}
            existing={quotation.pay_token ? `${LIVE_SITE}/pay/${quotation.pay_token}` : null}
            paidOn={quotation.paid_at ? new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: timezone }).format(new Date(quotation.paid_at)) : null}
          />
        </Section>
      )}

      <Section id="status" title="Where it stands">
        <div className="flex flex-wrap gap-2">
          {quotation.status === "draft" && statusButton("sent", "Mark as sent", true)}
          {(quotation.status === "sent" || quotation.status === "expired") && (
            <>
              {statusButton("accepted", "Accepted", true)}
              {statusButton("rejected", "Rejected")}
              {quotation.status === "sent" && statusButton("expired", "Expired")}
            </>
          )}
          {quotation.status !== "draft" && statusButton("draft", "Back to draft")}
        </div>
        {quotation.status === "accepted" && deal && dealStage && isOpenStage(dealStage) && (
          <div className="mt-4 rounded-card bg-green-50 p-4">
            <p className="look-name">Mark the deal as won too?</p>
            <p className="look-body pb-3 text-ink-2">“{deal.title}” is still open.</p>
            <MoveTo
              deal={{ id: deal.id, title: deal.title, stage: dealStage, lostReason: null, client: quotation.contact.full_name, amount: deal.value ? formatMoney(deal.value, deal.currency) : null }}
              stage="won"
              className="pill pill-main"
            >
              Mark deal as won
            </MoveTo>
          </div>
        )}
      </Section>

      <Section id="items" title={`Items (${quotation.items.length})`}>
        {locked && <p className="look-body pb-2 text-ink-2">This quotation is {quotation.status}, so its items are final.</p>}
        {quotation.items.length === 0 ? (
          <p className="look-body pb-3 text-ink-2">Nothing yet. Add the first thing you&apos;re offering below.</p>
        ) : (
          <ul>
            {quotation.items.map((item) => (
              <ItemRow key={item.id} item={item} quotationId={quotation.id} currency={quotation.currency} locked={locked} money={{ each: money(item.unit_price), total: money(item.line_total) }}>
                <ActionButton action={removeItem} fields={{ itemId: item.id }} pendingLabel="Removing…" tone="quiet">
                  Remove
                </ActionButton>
              </ItemRow>
            ))}
          </ul>
        )}
        {!locked && (
          <div className="mt-3 rounded-card border-[1.5px] border-dashed border-line-strong p-4">
            <h3 className="look-name pb-3">Add an item</h3>
            <div className="pb-4">
              <PriceListPicker quotationId={quotation.id} items={priceItems} currency={quotation.currency} canMakeList={membership.role !== "member"} />
            </div>
            <ItemForm quotationId={quotation.id} currency={quotation.currency} />
          </div>
        )}
      </Section>

      <Section id="details" title="Details, discount and tax">
        <PhoneFold label="Change details, discount and tax" summary={detailsSummary(quotation)}>
          <DetailsForm quotation={quotation} today={today} />
        </PhoneFold>
      </Section>

      <div className="pt-6 pb-4">
        <Fold label="More options">
          <p className="look-body mb-3 text-ink-2">You can&apos;t get it back. Its number is never used again.</p>
          <ActionButton
            action={deleteQuotation}
            fields={{ quotationId: quotation.id }}
            pendingLabel="Deleting…"
            confirm={{ title: `Delete ${quotationNumber(quotation.number)}?`, text: "It goes for everyone in your team, and you can't get it back." }}
            tone="danger"
          >
            Delete quotation
          </ActionButton>
        </Fold>
      </div>
    </Page>
  );
}

/** One line saying what the folded details hold now, for phones. */
function detailsSummary(q: { valid_until: string | null; discount_type: string | null; discount_value: string | null; tax_name: string | null; tax_rate: string | null }) {
  const parts = [
    q.valid_until ? `Valid until ${new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", timeZone: "UTC" }).format(Date.parse(q.valid_until))}` : null,
    q.discount_type === "percent" ? `${Number(q.discount_value)}% off` : q.discount_type === "amount" ? "Discount" : "No discount",
    q.tax_rate && Number(q.tax_rate) > 0 ? `${q.tax_name || "Tax"} ${Number(q.tax_rate)}%` : "No tax",
  ];
  return parts.filter(Boolean).join(" · ");
}
