"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";

type Item = { href: string; label: string; icon: IconName };

/** Your daily work. */
const WORK: Item[] = [
  { href: "/today", label: "Today", icon: "star" },
  { href: "/contacts", label: "Clients", icon: "clients" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/quotations", label: "Quotations", icon: "quote" },
];

/** Setting things up. Settings holds the business, team, messages and data pages. */
const SETUP: Item[] = [
  { href: "/more", label: "Settings", icon: "settings" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

/** Pages that live under Settings, so Settings stays lit on them. */
const UNDER_SETTINGS = ["/team"];

/** The menu in the side bar on computers. The page you are on is lit up. */
export function SideNav() {
  const pathname = usePathname();
  const isHere = (href: string) =>
    pathname === href || pathname.startsWith(`${href}/`) || (href === "/more" && UNDER_SETTINGS.some((page) => pathname.startsWith(page)));
  const list = (items: Item[]) => (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon }) => (
        <li key={href}>
          <Link href={href} data-tour={href} aria-current={isHere(href) ? "page" : undefined} className="desk-nav-link">
            <Icon name={icon} className="size-[18px] shrink-0" />
            {label}
          </Link>
        </li>
      ))}
    </ul>
  );
  return (
    <nav aria-label="Main" className="desk-nav">
      {list(WORK)}
      <p className="desk-nav-heading">Set up</p>
      {list(SETUP)}
    </nav>
  );
}
