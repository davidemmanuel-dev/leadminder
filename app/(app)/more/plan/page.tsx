import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { ManageButton, TransferButton, UpgradeButton } from "@/components/plans/plan-buttons";
import { BackLink } from "@/components/ui/back-link";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { TitleTip } from "@/components/ui/title-tip";
import { ArrivalToast } from "@/components/ui/toast";
import { TIPS } from "@/lib/help/tips";
import { getPlan, getPlanRenews, type Plan } from "@/lib/plans/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { FREE_CLIENTS, FREE_PEOPLE, PLANS, type BillingPeriod, type Tier } from "@/supabase/functions/_shared/billing";

export const metadata: Metadata = { title: "Plan" };

const PAGE = "mx-auto max-w-[960px] px-4 pt-2 pb-8 sm:px-6";
const naira = (amount: number) => `₦${amount.toLocaleString("en-NG")}`;
const TIER_NAMES: Record<Tier, string> = { free: "Free", pro: "Pro", max: "Max" };

const PERKS: Record<Tier, string[]> = {
  free: [`${FREE_CLIENTS} clients`, `${FREE_PEOPLE} person`, "Clients, deals, follow-ups and quotations", "Spreadsheet downloads"],
  pro: ["As many clients as you like", `Up to ${PLANS.pro.people} people`, "Everything in Free", "Reports", "Morning summary email"],
  max: ["As many clients as you like", `Up to ${PLANS.max.people} people`, "Everything in Pro", "A client form link for Instagram and WhatsApp", "Team results and passing work to a teammate", "Pay now links on quotations: get paid straight to your bank", "Priority help by email", "Your logo on quotations", "PDF downloads of your lists"],
};

export default function PlanPage({ searchParams }: PageProps<"/more/plan">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/more">More</BackLink>
            <h1 className="look-title flex min-h-11 items-center">Plan</h1>
            <ListSkeleton label="Loading your plan" />
          </main>
        </>
      }
    >
      <PlanContent searchParams={searchParams} />
    </Suspense>
  );
}

async function PlanContent({ searchParams }: Pick<PageProps<"/more/plan">, "searchParams">) {
  const { membership } = await requireWorkspace("/more/plan");
  const { id, name, timezone } = membership.workspace;
  const [plan, renews, { paid: arrived, period: asked }] = await Promise.all([getPlan(id), getPlanRenews(id), searchParams]);
  const period: BillingPeriod = asked === "year" ? "year" : "month";
  const canChange = membership.role !== "member";
  const until = plan.paid_until ? new Intl.DateTimeFormat("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: timezone }).format(new Date(plan.paid_until)) : null;

  return (
    <>
      {arrived && <ArrivalToast params={["paid"]} text={plan.paid && !plan.gift ? `Thank you! You're on ${TIER_NAMES[plan.tier]}.` : "Thank you! We're confirming your payment. It can take a minute."} />}
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/more">More</BackLink>
        <div className="flex min-h-11 items-center">
          <TitleTip title="Plan" tip={TIPS.plan} />
        </div>

        <section aria-label={`Your plan: ${TIER_NAMES[plan.tier]}`} className="mt-4 rounded-[20px] border border-line bg-surface p-5">
          <p className="small font-bold text-ink-2">{name} is on</p>
          <h2 className="look-headline">{TIER_NAMES[plan.tier]}</h2>
          {plan.paid && until && <p className="look-body pt-1 text-ink-2">{statusLine(plan, until)}</p>}
          <ul className="mt-5 grid gap-4 sm:grid-cols-2">
            <Usage label="Clients" used={plan.clients} most={plan.client_limit} />
            <Usage label="People in your team" used={plan.people} most={plan.member_limit} />
          </ul>
          {renews && canChange && (
            <div className="mt-5">
              <ManageButton />
            </div>
          )}
        </section>

        <div className="mt-8 flex flex-col gap-3 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="look-heading px-1 text-ink-2">Choose a plan</h2>
          <nav aria-label="How often to pay" className="segments sm:min-w-[300px]">
            <Link href="/more/plan" aria-current={period === "month" ? "page" : undefined} className="segment">
              Monthly
            </Link>
            <Link href="/more/plan?period=year" aria-current={period === "year" ? "page" : undefined} className="segment">
              Yearly: 2 months free
            </Link>
          </nav>
        </div>

        <div className="mt-4 grid gap-4 lg:grid-cols-3">
          {(["free", "pro", "max"] as const).map((tier) => (
            <PlanCard key={tier} tier={tier} period={period} plan={plan} canChange={canChange} renews={renews} businessName={name} />
          ))}
        </div>

        <p className="small px-1 pt-5 text-ink-2">Payments are made on Paystack&apos;s secure page, by card or bank transfer. LeadMinder never sees your card. A card payment renews by itself and you can cancel any time; a bank transfer pays once. Nothing is deleted when a plan ends.</p>
      </main>
    </>
  );
}

function statusLine(plan: Plan, until: string) {
  if (plan.gift) return `Max is free until ${until}, as a thank-you for being one of the first. Choose a plan before then to keep everything.`;
  if (plan.cancelled) return `Won't renew by itself. It stays on ${TIER_NAMES[plan.tier]} until ${until}, then goes back to Free unless you pay again. Nothing is deleted.`;
  return `Paid ${plan.billing_period === "year" ? "yearly" : "monthly"}. Renews by itself around ${until}.`;
}

function PlanCard({ tier, period, plan, canChange, renews, businessName }: { tier: Tier; period: BillingPeriod; plan: Plan; canChange: boolean; renews: boolean; businessName: string }) {
  const current = plan.tier === tier && (tier === "free" || plan.gift || plan.billing_period === period || plan.cancelled);
  const price = tier === "free" ? 0 : PLANS[tier].price[period];
  const was = tier === "free" ? undefined : PLANS[tier].was?.[period];
  const paying = plan.paid && !plan.gift && !plan.cancelled && plan.tier === tier;
  const stepDown = plan.paid && !plan.gift && plan.tier === "max" && tier === "pro";
  return (
    <section aria-labelledby={`plan-${tier}`} className={`flex flex-col rounded-[20px] border bg-surface p-5 ${tier === "pro" ? "border-ink" : "border-line"}`}>
      <div className="flex items-center justify-between gap-2">
        <h3 id={`plan-${tier}`} className="look-name">{TIER_NAMES[tier]}</h3>
        {tier === "pro" && <span className="look-chip -my-1.5">Most popular</span>}
        {was && <span className="look-chip -my-1.5">Launch price</span>}
      </div>
      {was && (
        <p className="num pt-2 text-[15px] leading-5 text-ink-2">
          <s>
            <span className="sr-only">Normally </span>
            {naira(was)}
          </s>
        </p>
      )}
      <p className={was ? "" : "pt-2"}>
        <span className="look-headline num">{naira(price)}</span> <span className="text-ink-2">{tier === "free" ? "for ever" : period === "year" ? "a year" : "a month"}</span>
      </p>
      {tier !== "free" && period === "year" && <p className="small text-ink-2">{naira(PLANS[tier].price.month)} a month would be {naira(PLANS[tier].price.month * 12)} a year</p>}
      <ul className="mt-4 flex flex-1 flex-col gap-2.5">
        {PERKS[tier].map((perk) => (
          <li key={perk} className="flex items-start gap-2.5">
            <Icon name="tick" className="mt-0.5 size-5 shrink-0" />
            <span>{perk}</span>
          </li>
        ))}
      </ul>
      <div className="mt-5">
        {tier === "free" ? (
          plan.tier === "free" ? <p className="look-body font-semibold">Your plan</p> : <p className="small text-ink-2">Where a business goes when it stops paying. Nothing is deleted.</p>
        ) : current && !plan.gift ? (
          <p className="look-body font-semibold">Your plan</p>
        ) : canChange ? (
          <UpgradeButton plan={tier} period={period} main={tier === "pro"} label={paying ? `Switch to ${period === "year" ? "yearly" : "monthly"}` : `Choose ${TIER_NAMES[tier]}`} />
        ) : (
          <p className="small text-ink-2">Ask the owner of {businessName} to choose a plan.</p>
        )}
        {tier !== "free" && canChange && !renews && !stepDown && (
          <div className="mt-3">
            <TransferButton plan={tier} period={period} />
          </div>
        )}
      </div>
    </section>
  );
}

function Usage({ label, used, most }: { label: string; used: number; most: number | null }) {
  const share = most ? Math.min(1, used / most) : 0;
  return (
    <li>
      <p className="flex items-baseline justify-between gap-3">
        <span className="font-semibold">{label}</span>
        <span className="num text-ink-2">{most === null ? `${used}, no limit` : `${used} of ${most}`}</span>
      </p>
      {most !== null && (
        <div aria-hidden="true" className="mt-2 h-2 overflow-hidden rounded-full bg-soft">
          <div className="h-full rounded-full bg-green-700" style={{ width: `${Math.round(share * 100)}%` }} />
        </div>
      )}
    </li>
  );
}
