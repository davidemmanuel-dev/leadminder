import Link from "next/link";
import { SideNav } from "@/components/desk/side-nav";
import { BusinessBadge } from "@/components/look/business-logo";
import { ThemeSwitch } from "@/components/theme";
import { Icon } from "@/components/ui/icon";
import { initials } from "@/lib/format/name";
import type { Membership } from "@/lib/workspace/active";
import { switchWorkspace } from "@/lib/workspace/actions";

type SideBarProps = { name: string; memberships: Membership[]; activeId: string };

/**
 * On computers: the black bar on the left with the business, the menu, and you.
 * It stays black in light and dark; the page beside it changes. Phones use the
 * top bar and the bottom menu instead.
 */
export function SideBar({ name, memberships, activeId }: SideBarProps) {
  const business = memberships.find((m) => m.workspace.id === activeId)?.workspace.name ?? "";
  return (
    <aside aria-label="Menu" className="side-bar">
      <Link href="/today" aria-label="LeadMinder" className="desk-brand">
        Lead<span>Minder</span>
      </Link>
      <details className="desk-switcher">
        <summary>
          <BusinessBadge name={business} className="size-7 text-[11px]" />
          <span className="sr-only">Business: </span>
          <span className="min-w-0 flex-1 truncate">{business}</span>
          <Icon name="down" className="fold-arrow size-4 shrink-0" />
        </summary>
        <div className="desk-switcher-menu">
          {memberships.map((m) => (
            <form key={m.workspace.id} action={switchWorkspace}>
              <input type="hidden" name="workspaceId" value={m.workspace.id} />
              <button type="submit" aria-current={m.workspace.id === activeId ? "true" : undefined}>
                <span className="min-w-0 truncate">{m.workspace.name}</span>
                {m.workspace.id === activeId && <Icon name="tick" className="size-4 shrink-0" />}
              </button>
            </form>
          ))}
          <Link href="/onboarding">New business</Link>
        </div>
      </details>
      <SideNav />
      <div className="desk-you">
        <span aria-hidden="true" className="desk-you-badge">
          {initials(name)}
        </span>
        <span className="min-w-0 flex-1 truncate text-sm font-bold" title={name}>
          {name}
        </span>
        <ThemeSwitch />
        <form action="/auth/signout" method="post">
          <button type="submit" title="Sign out" aria-label="Sign out" className="desk-icon-button">
            <Icon name="logout" className="size-[18px]" />
          </button>
        </form>
      </div>
    </aside>
  );
}
