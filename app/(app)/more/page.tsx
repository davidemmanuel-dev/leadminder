import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { ThemePicker } from "@/components/theme";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { WorkspaceSwitcher } from "@/components/workspace/workspace-switcher";
import { listTeammates } from "@/lib/contacts/queries";
import { listMessages } from "@/lib/messages/queries";
import { getSummarySetting } from "@/lib/summary/queries";
import { requireWorkspace } from "@/lib/workspace/current";
import { clockLabel } from "@/supabase/functions/_shared/due";

export const metadata: Metadata = { title: "More" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6";
const TITLE = <h1 className="look-title flex min-h-11 items-center">More</h1>;

export default function MorePage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main className={PAGE}>
            {TITLE}
            <ListSkeleton label="Loading your settings" />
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
  const { id, name: businessName } = membership.workspace;
  const [teammates, messages, summary] = await Promise.all([listTeammates(id), listMessages(id), getSummarySetting(id, user.id)]);
  const links = [
    { href: "/quotations", label: "Quotations", hint: "Every quotation you have made, and where it stands" },
    { href: "/more/business", label: "Business", hint: "Name, contact details, logo, currency and time zone" },
    { href: "/more/messages", label: "Ready-made messages", hint: `${messages.length} ${messages.length === 1 ? "message" : "messages"} for WhatsApp` },
    { href: "/more/summary", label: "Morning summary", hint: summary.enabled ? `Email at ${clockLabel(summary.sendAt)}` : "Off" },
    { href: "/team", label: "Team", hint: "Invite people and choose what they can do" },
    { href: "/profile", label: "Your profile", hint: "Your name and password, or delete your account" },
    { href: "/more/data", label: "Your data", hint: "Download everything, or delete this business" },
  ];
  return (
    <>
      <TopBar current="/more" business={businessName} />
      <main className={`${PAGE} animate-fade`}>
        {TITLE}
        <div className="pt-2.5">
          <WorkspaceSwitcher memberships={memberships} activeId={id} people={teammates.length} />
        </div>
        <ul className="-mx-4 pt-3 sm:-mx-6">
          {links.map(({ href, label, hint }) => (
            <li key={href}>
              <Link href={href} className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2.5 -outline-offset-2 hover:bg-green-50 sm:rounded-card sm:px-6">
                <span className="min-w-0">
                  <span className="look-name block">{label}</span>
                  <span className="look-body num block text-ink-2">{hint}</span>
                </span>
                <Icon name="forward" className="size-[18px] shrink-0 text-ink-3" />
              </Link>
            </li>
          ))}
        </ul>
        <ThemePicker />
        <form action="/auth/signout" method="post" className="pt-8">
          <button type="submit" className="pill">
            Sign out
          </button>
        </form>
      </main>
    </>
  );
}
