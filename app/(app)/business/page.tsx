import type { Metadata } from "next";
import { getPlan } from "@/lib/plans/queries";
import { Suspense } from "react";
import { SettingsGroup, SettingsRow } from "@/components/look/settings-list";
import { TopBar } from "@/components/look/top-bar";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listClientFields } from "@/lib/clients/field-queries";
import { listTeammates } from "@/lib/contacts/queries";
import { listMessages } from "@/lib/messages/queries";
import { listPriceItems } from "@/lib/price-list/queries";
import { getSummarySetting } from "@/lib/summary/queries";
import { clockLabel } from "@/supabase/functions/_shared/due";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Business" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-3.5 pb-10 sm:px-6";
const TITLE = <h1 className="look-title flex min-h-11 items-center">Business</h1>;

/**
 * Every part of the business in one place, each with its own page: on phones this is where
 * they live (the side bar on computers lists each one).
 */
export default function BusinessHubPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/business" />
          <main id="content" className={PAGE}>
            {TITLE}
            <ListSkeleton label="Loading your business" />
          </main>
        </>
      }
    >
      <BusinessHub />
    </Suspense>
  );
}

async function BusinessHub() {
  const { user, membership } = await requireWorkspace("/business");
  const { id, name } = membership.workspace;
  const [prices, messages, fields, teammates, plan, summary] = await Promise.all([listPriceItems(id), listMessages(id), listClientFields(id), listTeammates(id), getPlan(id), getSummarySetting(id, user.id)]);
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  return (
    <>
      <TopBar current="/business" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        {TITLE}
        <p className="look-body text-ink-2">Everything that makes {name} yours. Each has its own page.</p>

        <SettingsGroup id="reports" title="How it's going">
          <SettingsRow href="/reports" icon="reports" label="Reports" hint="Money won, new clients and where they come from" />
          <SettingsRow href="/team/results" icon="results" label="Team results" hint="Who is bringing in the sales, and a monthly leaderboard" />
          <SettingsRow href="/more/summary" icon="morning" label="Morning summary" hint={summary.enabled ? `An email at ${clockLabel(summary.sendAt)}` : "Off. A short email of the day's work"} />
        </SettingsGroup>

        <SettingsGroup id="selling" title="What you sell and say">
          <SettingsRow href="/more/prices" icon="pdf" label="Products and services" hint={prices.length ? `${count(prices.length, "item", "items")} in your price list` : "Your price list, to add to quotations in one tap"} />
          <SettingsRow href="/more/messages" icon="whatsapp" label="Ready-made messages" hint={`${count(messages.length, "message", "messages")} to send on WhatsApp in one tap`} />
        </SettingsGroup>

        <SettingsGroup id="clients" title="How you work">
          <SettingsRow href="/more/fields" icon="data" label="Client details" hint={fields.length ? `${count(fields.length, "extra detail", "extra details")} on every client` : "Extra things to keep for every client"} />
          <SettingsRow href="/more/form" icon="form" label="Client form" hint="A link for Instagram and WhatsApp that brings in new leads" />
          <SettingsRow href="/more/stages" icon="pipeline" label="Business type and stages" hint="Your kind of business and your own deal stage names" />
        </SettingsGroup>

        <SettingsGroup id="people" title="Your business">
          <SettingsRow href="/more/business" icon="business" label="Business details" hint="Name, phone, logo, currency and time zone" />
          <SettingsRow href="/more/payouts" icon="payouts" label="Getting paid" hint="The bank account your customers pay into with Pay now" />
          <SettingsRow href="/more/plan" icon="plan" label="Plan" hint={plan.tier === "free" ? `Free: ${plan.clients} of ${plan.client_limit} clients used` : `${plan.tier === "max" ? "Max" : "Pro"}${plan.gift ? ", free for now as a thank-you" : ""}`} />
          <SettingsRow href="/team" icon="team" label="Team" hint={teammates.length === 1 ? "Just you. Invite people to help" : `${teammates.length} people. Invite or change roles`} />
        </SettingsGroup>
      </main>
    </>
  );
}
