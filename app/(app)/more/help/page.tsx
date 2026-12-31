import type { Metadata } from "next";
import Link from "next/link";
import { getTier } from "@/lib/plans/queries";
import { SUPPORT_EMAIL } from "@/lib/site";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { Suspense } from "react";
import { WatchHow } from "@/components/help/watch-how";
import { Page } from "@/components/look/page";
import { SettingsIcon } from "@/components/look/settings-list";
import { TourAgain } from "@/components/tour/tour-again";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ANSWERS } from "@/lib/help/answers";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Help" };

const PAGE = { current: "/more", back: { href: "/more", label: "More" }, title: "Questions and answers" };

export default function HelpPage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <ListSkeleton label="Loading" />
        </Page>
      }
    >
      <Help />
    </Suspense>
  );
}

async function Help() {
  const { membership } = await requireWorkspace("/more/help");
  const priority = hasFeature(await getTier(membership.workspace.id), "priority_help");
  const mail = `mailto:${SUPPORT_EMAIL}?subject=${encodeURIComponent(`Priority help: ${membership.workspace.name}`)}`;
  return (
    <Page {...PAGE} business={membership.workspace.name}>
      <div className="pb-3">
        <WatchHow />
      </div>
      {priority ? (
        <section aria-labelledby="priority-help" className="mb-5 rounded-[20px] border border-line bg-surface p-5">
          <p className="small font-bold text-ink-2">On Max</p>
          <h2 id="priority-help" className="look-name pt-1">Priority help</h2>
          <p className="look-body pt-1 text-ink-2">Stuck, or need something set up? Email us and we reply within one working day.</p>
          <a href={mail} className="pill pill-main mt-4 inline-flex">
            Email {SUPPORT_EMAIL}
          </a>
        </section>
      ) : (
        <p className="look-body mb-4 text-ink-2">
          Max businesses get priority help by email, answered within one working day. <Link href="/more/plan" className="font-semibold text-ink underline">See plans</Link>
        </p>
      )}
      <p className="look-body text-ink-2">Short answers to what people ask most. Tap a question to open it.</p>
      <div className="settings-card mt-5">
        <TourAgain className="settings-row">
          <SettingsIcon name="tour" />
          <span className="min-w-0 flex-1">
            <span className="look-name block">Show me around</span>
            <span className="look-body block text-ink-2">A one-minute tour of what each part does</span>
          </span>
          <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
        </TourAgain>
      </div>
      {ANSWERS.map(({ group, items }, g) => (
        <section key={group} aria-labelledby={`help-${g}`} className="pt-7">
          <h2 id={`help-${g}`} className="look-heading px-1 pb-2 text-ink-2">
            {group}
          </h2>
          <div className="settings-card">
            {items.map(({ q, a, link }) => (
              <div key={q} className="help-item">
                <Fold label={q}>
                  <p className="look-body pb-2">{a}</p>
                  {link && (
                    <Link href={link.href} className="link inline-flex min-h-11 items-center text-[15px]">
                      {link.label}
                    </Link>
                  )}
                </Fold>
              </div>
            ))}
          </div>
        </section>
      ))}
      <p className="look-body pt-8 pb-6 text-ink-2">Still stuck? Ask the person who invited you, or the owner of your business.</p>
    </Page>
  );
}
