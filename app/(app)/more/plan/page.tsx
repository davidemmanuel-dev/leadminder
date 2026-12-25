import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { PlanButton } from "@/components/plans/plan-buttons";
import { BackLink } from "@/components/ui/back-link";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { TitleTip } from "@/components/ui/title-tip";
import { ArrivalToast } from "@/components/ui/toast";
import { TIPS } from "@/lib/help/tips";
import { getPlan } from "@/lib/plans/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { FREE_CLIENTS, FREE_PEOPLE, PAID_PEOPLE, PLAN_PRICE_NAIRA } from "@/supabase/functions/_shared/billing";

export const metadata: Metadata = { title: "Plan" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";
const PRICE = `₦${PLAN_PRICE_NAIRA.toLocaleString("en-NG")}`;

export default function PlanPage({ searchParams }: PageProps<"/more/plan">) {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/business">Business</BackLink>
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
  const [plan, { paid: arrived }] = await Promise.all([getPlan(id), searchParams]);
  const canChange = membership.role !== "member";
  const until = plan.paid_until ? new Intl.DateTimeFormat("en-GB", { weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: timezone }).format(new Date(plan.paid_until)) : null;

  return (
    <>
      {arrived && <ArrivalToast params={["paid"]} text={plan.paid ? "Thank you! You're on the paid plan." : "Thank you! We're confirming your payment. It can take a minute."} />}
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/business">Business</BackLink>
        <div className="flex min-h-11 items-center">
          <TitleTip title="Plan" tip={TIPS.plan} />
        </div>

        <section aria-labelledby="current-plan" className="mt-4 rounded-[20px] border border-line bg-surface p-5">
          <p className="small font-bold text-ink-2">{name} is on</p>
          <h2 id="current-plan" className="look-headline">{plan.paid ? "The paid plan" : "The free plan"}</h2>
          {plan.paid && until && (
            <p className="look-body pt-1 text-ink-2">
              {plan.cancelled ? `Cancelled. It stays paid until ${until}, then goes back to free. Nothing is deleted.` : `Renews by itself around ${until}.`}
            </p>
          )}
          <ul className="mt-5 flex flex-col gap-4">
            <Usage label="Clients" used={plan.clients} most={plan.client_limit} />
            <Usage label="People in your team" used={plan.people} most={plan.member_limit} />
          </ul>
          {plan.paid && canChange && (
            <div className="mt-5">
              <PlanButton kind="manage" label="Change card or cancel" />
            </div>
          )}
        </section>

        {(!plan.paid || plan.cancelled) && (
          <section aria-labelledby="paid-plan" className="mt-4 rounded-[20px] border border-line bg-surface p-5">
            <h2 id="paid-plan" className="look-name">The paid plan</h2>
            <p className="pt-1">
              <span className="look-headline num">{PRICE}</span> <span className="text-ink-2">a month</span>
            </p>
            <ul className="mt-4 flex flex-col gap-2.5">
              <Perk>As many clients as you like (free: {FREE_CLIENTS})</Perk>
              <Perk>Up to {PAID_PEOPLE} people in your team (free: {FREE_PEOPLE})</Perk>
              <Perk>Everything else you have now</Perk>
              <Perk>Cancel any time. If you stop, nothing is deleted.</Perk>
            </ul>
            <div className="mt-5">
              {canChange ? (
                <PlanButton kind="upgrade" label={plan.paid ? `Keep paying, ${PRICE} a month` : `Upgrade for ${PRICE} a month`} />
              ) : (
                <p className="look-body text-ink-2">Ask the owner of {name} to upgrade.</p>
              )}
            </div>
          </section>
        )}

        <p className="small px-1 pt-5 pb-8 text-ink-2">Payments are made on Paystack&apos;s secure page, by card, bank transfer or USSD. LeadMinder never sees your card.</p>
      </main>
    </>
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

function Perk({ children }: { children: React.ReactNode }) {
  return (
    <li className="flex items-start gap-2.5">
      <Icon name="tick" className="mt-0.5 size-5 shrink-0" />
      <span>{children}</span>
    </li>
  );
}
