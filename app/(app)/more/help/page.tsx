import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { Page } from "@/components/look/page";
import { SettingsIcon } from "@/components/look/settings-list";
import { TourAgain } from "@/components/tour/tour-again";
import { Fold } from "@/components/ui/fold";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ANSWERS } from "@/lib/help/answers";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Help" };

const PAGE = { current: "/more", back: { href: "/more", label: "Settings" }, title: "Questions and answers" };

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
  return (
    <Page {...PAGE} business={membership.workspace.name}>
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
