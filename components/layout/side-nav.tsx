"use client";

import { CalendarCheck, CircleUser, KanbanSquare, Users, UsersRound } from "lucide-react";
import Link from "next/link";
import { usePathname } from "next/navigation";

const ITEMS = [
  { href: "/today", label: "Today", icon: CalendarCheck },
  { href: "/contacts", label: "Contacts", icon: Users },
  { href: "/deals", label: "Deals", icon: KanbanSquare },
  { href: "/team", label: "Team", icon: UsersRound },
  { href: "/profile", label: "Profile", icon: CircleUser },
] as const;

/**
 * The main menu. A row that scrolls sideways on phones, a vertical list in
 * the sidebar on wide screens; the current section is highlighted.
 */
export function SideNav({ className = "" }: { className?: string }) {
  const pathname = usePathname();

  return (
    <nav aria-label="Main" className={className}>
      <ul className="-mx-1 flex gap-1 overflow-x-auto px-1 pb-1 lg:mx-0 lg:flex-col lg:overflow-visible lg:px-0 lg:pb-0">
        {ITEMS.map(({ href, label, icon: Icon }) => {
          const active = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href} className="shrink-0">
              <Link
                href={href}
                aria-current={active ? "page" : undefined}
                className={`flex items-center gap-2.5 rounded-lg px-3 py-2 text-sm font-medium transition-colors focus-visible:outline-2 focus-visible:outline-violet-400 ${
                  active ? "bg-side-active text-side-active-ink" : "text-neutral-400 hover:bg-white/5 hover:text-white"
                }`}
              >
                <Icon aria-hidden="true" className={`size-4 ${active ? "text-side-active-icon" : "text-neutral-500"}`} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
