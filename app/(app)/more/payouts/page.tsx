import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { PayoutForm } from "@/components/payouts/payout-form";
import { FeatureLocked } from "@/components/plans/feature-locked";
import { BackLink } from "@/components/ui/back-link";
import { FormAlert } from "@/components/ui/form-alert";
import { ListSkeleton } from "@/components/ui/skeleton";
import { TitleTip } from "@/components/ui/title-tip";
import { TIPS } from "@/lib/help/tips";
import { getPayoutAccount, listBanks } from "@/lib/payouts/queries";
import { getTier } from "@/lib/plans/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";

export const metadata: Metadata = { title: "Getting paid" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 pb-10 sm:px-6";

export default function PayoutsPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/business">Business</BackLink>
            <h1 className="look-title flex min-h-11 items-center">Getting paid</h1>
            <ListSkeleton label="Loading" />
          </main>
        </>
      }
    >
      <Payouts />
    </Suspense>
  );
}

async function Payouts() {
  const { membership } = await requireWorkspace("/more/payouts");
  const { id, name } = membership.workspace;
  const [tier, account] = await Promise.all([getTier(id), getPayoutAccount(id)]);
  const onMax = hasFeature(tier, "pay_now");
  const canEdit = membership.role !== "member";
  const banks = onMax && canEdit ? await listBanks(id) : null;
  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/business">Business</BackLink>
        <div className="flex min-h-11 items-center pb-2">
          <TitleTip title="Getting paid" tip={TIPS.payouts} />
        </div>
        {!onMax ? (
          <FeatureLocked feature="pay_now" title="Get paid from your quotations">
            Send a quotation with a Pay now link. Your customer pays by card, transfer or USSD, the money goes straight to your bank, and the deal moves to Won by itself.
          </FeatureLocked>
        ) : (
          <div className="space-y-5">
            <section aria-label="Bank account" className="rounded-[20px] border border-line bg-surface p-5">
              <p className="small font-bold text-ink-2">Customers pay into</p>
              {account ? (
                <>
                  <p className="look-headline pt-1">{account.account_name}</p>
                  <p className="look-body num text-ink-2">
                    {account.bank_name} · ••••{account.account_last4}
                  </p>
                </>
              ) : (
                <p className="look-body pt-1 text-ink-2">No bank account yet. Add one to put a Pay now link on your quotations.</p>
              )}
              <p className="small pt-3 text-ink-2">LeadMinder takes no fee. Paystack&apos;s own fee (1.5% + ₦100, at most ₦2,000) comes out of each payment.</p>
            </section>
            {canEdit &&
              (banks ? <PayoutForm banks={banks} changing={Boolean(account)} /> : <FormAlert tone="info">Payments aren&apos;t switched on for LeadMinder yet, so a bank account can&apos;t be added. Please try again later.</FormAlert>)}
          </div>
        )}
      </main>
    </>
  );
}
