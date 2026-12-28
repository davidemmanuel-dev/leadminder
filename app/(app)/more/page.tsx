import type { Metadata } from "next";
import { Suspense } from "react";
import { MENU_GROUPS, isPage } from "@/components/look/menu";
import { SettingsGroup, SettingsIcon, SettingsRow } from "@/components/look/settings-list";
import { TopBar } from "@/components/look/top-bar";
import { TourAgain } from "@/components/tour/tour-again";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-switcher";
import { listClientFields } from "@/lib/clients/field-queries";
import { listTeammates } from "@/lib/contacts/queries";
import { listMessages } from "@/lib/messages/queries";
import { getPlan } from "@/lib/plans/queries";
import { listPriceItems } from "@/lib/price-list/queries";
import { getSummarySetting } from "@/lib/summary/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { clockLabel } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "More" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-3.5 pb-10 sm:px-6";
const TITLE = <h1 className="look-title flex min-h-11 items-center">More</h1>;

/**
 * Everything that isn't Today, Clients, Deals or Quotes, in the same groups and words as the side
 * bar on computers (components/look/menu.ts). Each part keeps its own page; this page only lists them.
 */
export default function MorePage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            {TITLE}
            <ListSkeleton label="Loading" />
          </main>
        </>
      }
    >
      <MoreContent />
    </Suspense>
  );
}

async function MoreContent() {
  const { user, memberships, membership } = await requireWorkspace("/more");
  const { id, name } = membership.workspace;
  const [prices, messages, fields, teammates, plan, summary] = await Promise.all([
    listPriceItems(id),
    listMessages(id),
    listClientFields(id),
    listTeammates(id),
    getPlan(id),
    getSummarySetting(id, user.id),
  ]);
  const count = (n: number, one: string, many: string) => `${n} ${n === 1 ? one : many}`;
  // A short line under each name, saying what's there now.
  const HINTS: Record<string, string> = {
    "/reports": "Money won, new clients and where they come from",
    "/team/results": "Who is bringing in the sales, and a monthly leaderboard",
    "/more/summary": summary.enabled ? `An email at ${clockLabel(summary.sendAt)}` : "Off. A short email of the day's work",
    "/more/prices": prices.length ? `${count(prices.length, "item", "items")} in your price list` : "Your price list, to add to quotations in one tap",
    "/more/messages": `${count(messages.length, "message", "messages")} to send on WhatsApp in one tap`,
    "/contacts/import": "From your phone, a pasted list or a spreadsheet",
    "/more/fields": fields.length ? `${count(fields.length, "extra detail", "extra details")} on every client` : "Extra things to keep for every client",
    "/more/form": "A link for Instagram and WhatsApp that brings in new leads",
    "/more/stages": "Your kind of business and your own deal stage names",
    "/more/business": "Name, phone, logo, currency and time zone",
    "/team": teammates.length === 1 ? "Just you. Invite people to help" : `${teammates.length} people. Invite or change roles`,
    "/more/plan": plan.tier === "free" ? `Free: ${plan.clients} of ${plan.client_limit} clients used` : `${plan.tier === "max" ? "Max" : "Pro"}${plan.gift ? ", free for now as a thank-you" : ""}`,
    "/more/payouts": "The bank account your customers pay into with Pay now",
    "/profile": `${user.fullName || "Add your name"}: password, look and text size`,
    "/more/data": "Download your lists, or delete",
    "/more/help": hasFeature(plan.tier, "priority_help") ? "Short answers, and priority help by email" : "Short answers to common questions",
    "/privacy": "What we keep, why, and your rights",
    "/terms": "The agreement for using LeadMinder",
    "/cookies": "Only essential ones. No tracking or ads",
  };
  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-fade`}>
        {TITLE}
        <p className="look-body text-ink-2">Everything else for {name}, in one place. Each part has its own page.</p>

        {MENU_GROUPS.map((group) => (
          <SettingsGroup key={group.id} id={group.id} title={group.title}>
            {group.items.map((item) =>
              isPage(item) ? (
                <SettingsRow key={item.href} href={item.href} icon={item.icon} label={item.label} hint={HINTS[item.href] ?? ""} />
              ) : (
                <li key="tour">
                  <TourAgain className="settings-row">
                    <SettingsIcon name={item.icon} />
                    <span className="min-w-0 flex-1">
                      <span className="look-name block">{item.label}</span>
                      <span className="look-body block text-ink-2">A short tour of what each part does</span>
                    </span>
                    <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
                  </TourAgain>
                </li>
              ),
            )}
          </SettingsGroup>
        )).flatMap((section, i) =>
          // Switching business, or making a new one, sits under Your business.
          MENU_GROUPS[i].id === "business"
            ? [
                section,
                <div key="switch" className="pt-3">
                  <WorkspaceSwitcher memberships={memberships} activeId={id} people={teammates.length} />
                </div>,
              ]
            : [section],
        )}
      </main>
    </>
  );
}
