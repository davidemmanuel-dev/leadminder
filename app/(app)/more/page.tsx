import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { PersonAvatar } from "@/components/look/person";
import { SettingsGroup, SettingsIcon, SettingsRow } from "@/components/look/settings-list";
import { TopBar } from "@/components/look/top-bar";
import { TourAgain } from "@/components/tour/tour-again";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-switcher";
import { listTeammates } from "@/lib/contacts/queries";
import { listMessages } from "@/lib/messages/queries";
import { getSummarySetting } from "@/lib/summary/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { clockLabel } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "Settings" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-3.5 pb-10 sm:px-6";
const TITLE = <h1 className="look-title flex min-h-11 items-center">Settings</h1>;

export default function SettingsPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            {TITLE}
            <ListSkeleton label="Loading your settings" />
          </main>
        </>
      }
    >
      <SettingsContent />
    </Suspense>
  );
}

async function SettingsContent() {
  const { user, memberships, membership } = await requireWorkspace("/more");
  const { id, name: businessName } = membership.workspace;
  const [teammates, messages, summary] = await Promise.all([listTeammates(id), listMessages(id), getSummarySetting(id, user.id)]);
  const people = teammates.length;
  return (
    <>
      <TopBar current="/more" business={businessName} />
      <main id="content" className={`${PAGE} animate-fade`}>
        {TITLE}
        <p className="look-body text-ink-2">Set up your business, your team and your tools. You only need to do this once.</p>

        <Link href="/profile" className="settings-card settings-row mt-5">
          <PersonAvatar id={user.id} name={user.fullName || user.email} />
          <span className="min-w-0 flex-1">
            <span className="look-name block wrap-anywhere">{user.fullName || "Add your name"}</span>
            <span className="look-body block text-ink-2 wrap-anywhere">Your profile, password, look and text size</span>
          </span>
          <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
        </Link>

        <div className="pt-4">
          <WorkspaceSwitcher memberships={memberships} activeId={id} people={people} />
        </div>

        <SettingsGroup id="business" title="Your business">
          <SettingsRow href="/more/business" icon="business" label="Business details" hint="Name, phone, logo, currency and time zone" />
          <SettingsRow href="/more/stages" icon="pipeline" label="Business type and stages" hint="Your kind of business and your own deal stage names" />
          <SettingsRow href="/team" icon="team" label="Team" hint={people === 1 ? "Just you. Invite people to help" : `${people} people. Invite or change roles`} />
          <SettingsRow href="/more/summary" icon="morning" label="Morning summary" hint={summary.enabled ? `An email at ${clockLabel(summary.sendAt)}` : "Off. A short email of the day's work"} />
        </SettingsGroup>

        <SettingsGroup id="tools" title="Selling tools">
          <SettingsRow
            href="/more/messages"
            icon="whatsapp"
            label="Ready-made messages"
            hint={`${messages.length} ${messages.length === 1 ? "message" : "messages"} to send on WhatsApp in one tap`}
          />
          <SettingsRow href="/more/fields" icon="clients" label="Client details" hint="Extra things to keep for every client" />
          <SettingsRow href="/more/prices" icon="quote" label="Products and services" hint="Your price list, to add to quotations in one tap" />
          <SettingsRow href="/contacts/import" icon="import" label="Add many clients" hint="From your phone, a pasted list or a spreadsheet" />
        </SettingsGroup>

        <SettingsGroup id="data" title="Your data">
          <SettingsRow href="/more/data" icon="data" label="Download or delete" hint="Get your lists as PDF or spreadsheet files" />
        </SettingsGroup>

        <SettingsGroup id="help" title="Help">
          <SettingsRow href="/more/help" icon="help" label="Questions and answers" hint="Short answers to common questions" />
          <li>
            <TourAgain className="settings-row">
              <SettingsIcon name="tour" />
              <span className="min-w-0 flex-1">
                <span className="look-name block">Show me around</span>
                <span className="look-body block text-ink-2">A short tour of what each part does</span>
              </span>
              <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
            </TourAgain>
          </li>
        </SettingsGroup>

        <SettingsGroup id="legal" title="Privacy and terms">
          <SettingsRow href="/privacy" icon="privacy" label="Privacy Policy" hint="What we keep, why, and your rights" />
          <SettingsRow href="/terms" icon="quote" label="Terms of Service" hint="The agreement for using LeadMinder" />
          <SettingsRow href="/cookies" icon="data" label="Cookies" hint="Only essential ones. No tracking or ads" />
        </SettingsGroup>
      </main>
    </>
  );
}
