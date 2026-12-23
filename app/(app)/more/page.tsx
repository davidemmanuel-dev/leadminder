import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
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

export default function MorePage() {
  return (
    <div className="flex animate-fade flex-col gap-3.5">
      <h1 className="title">More</h1>
      <Suspense fallback={<ListSkeleton label="Loading your settings" />}>
        <MoreLinks />
      </Suspense>
      <ThemePicker />
      <form action="/auth/signout" method="post" className="mt-2">
        <button type="submit" className="btn btn-plain">
          Sign out
        </button>
      </form>
    </div>
  );
}

async function MoreLinks() {
  const { user, memberships, membership } = await requireWorkspace("/more");
  const { id } = membership.workspace;
  const [teammates, messages, summary] = await Promise.all([listTeammates(id), listMessages(id), getSummarySetting(id, user.id)]);
  const links = [
    { href: "/more/messages", label: "Ready-made messages", hint: `${messages.length} ${messages.length === 1 ? "message" : "messages"} for WhatsApp` },
    { href: "/more/summary", label: "Morning summary", hint: summary.enabled ? `Email at ${clockLabel(summary.sendAt)}` : "Off" },
    { href: "/team", label: "Team", hint: "Invite people and choose what they can do" },
    { href: "/profile", label: "Your profile", hint: "Your name and password" },
  ];
  return (
    <>
      <WorkspaceSwitcher memberships={memberships} activeId={id} people={teammates.length} />
      <ul className="rounded-card bg-soft py-1">
        {links.map(({ href, label, hint }) => (
          <li key={href}>
            <Link href={href} className="press flex min-h-[60px] items-center justify-between gap-3 rounded-card px-4 py-2">
              <span>
                <span className="block font-semibold">{label}</span>
                <span className="small num block text-ink-2">{hint}</span>
              </span>
              <Icon name="forward" className="size-[18px] text-ink-3" weight={2.2} />
            </Link>
          </li>
        ))}
      </ul>
    </>
  );
}
