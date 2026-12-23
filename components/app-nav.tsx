"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";

const LINKS = [
  { href: "/today", label: "Today" },
  { href: "/contacts", label: "Clients" },
  { href: "/deals", label: "Deals" },
  { href: "/team", label: "Team" },
  { href: "/profile", label: "Profile" },
];

const TABS = [
  { href: "/today", label: "Today", icon: "M12 7v5l3 2M21 12a9 9 0 1 1-18 0 9 9 0 0 1 18 0Z" },
  { href: "/contacts", label: "Clients", icon: "M16 8a4 4 0 1 1-8 0 4 4 0 0 1 8 0ZM4 21c1-5 4-7 8-7s7 2 8 7" },
  { href: "/contacts/new", label: "Add", icon: "M12 5v14M5 12h14" },
  { href: "/deals", label: "Deals", icon: "M3 9a2 2 0 0 1 2-2h14a2 2 0 0 1 2 2v9a2 2 0 0 1-2 2H5a2 2 0 0 1-2-2ZM9 7V4h6v3" },
  { href: "/more", label: "More", icon: "M4 7h16M4 12h16M4 17h16" },
];

function isCurrent(pathname: string, href: string) {
  if (pathname === "/contacts/new") return href === "/contacts/new";
  if (href === "/more" && (pathname === "/team" || pathname === "/profile")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Links across the top on wider screens. */
export function TopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="hidden gap-1 sm:flex">
      {LINKS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(pathname, href) ? "page" : undefined}
          className="rounded-lg px-3 py-2 font-medium text-muted hover:bg-surface hover:text-ink focus-visible:outline-2 focus-visible:outline-accent aria-[current=page]:text-accent"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** The bar near the thumb on phones. */
export function BottomNav() {
  const pathname = usePathname();
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid grid-cols-5 border-t border-line bg-page px-1 pt-1.5 pb-[max(0.5rem,env(safe-area-inset-bottom))] sm:hidden"
    >
      {TABS.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(pathname, href) ? "page" : undefined}
          className={`flex min-h-13 flex-col items-center justify-center gap-0.5 rounded-xl text-[13px] font-semibold focus-visible:outline-2 focus-visible:outline-accent ${
            label === "Add" ? "mx-1.5 bg-accent text-on-accent" : "text-muted aria-[current=page]:text-accent"
          }`}
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-6 fill-none stroke-current stroke-2" strokeLinecap="round" strokeLinejoin="round">
            <path d={icon} />
          </svg>
          {label}
        </Link>
      ))}
    </nav>
  );
}
