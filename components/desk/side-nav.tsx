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
  { href: "/more/prices", label: "Products", icon: "pdf" },
  { href: "/more/messages", label: "Messages", icon: "whatsapp" },
  { href: "/reports", label: "Reports", icon: "reports" },
  { href: "/team/results", label: "Team results", icon: "results" },
];

/** Setting things up: each part of the business has its own place, then Settings and Profile. */
const SETUP: Item[] = [
  { href: "/more/business", label: "Business", icon: "business" },
  { href: "/team", label: "Team", icon: "team" },
  { href: "/more/plan", label: "Plan", icon: "plan" },
  { href: "/more/payouts", label: "Getting paid", icon: "payouts" },
  { href: "/more/fields", label: "Client details", icon: "data" },
  { href: "/more/form", label: "Client form", icon: "form" },
  { href: "/more/stages", label: "Stages", icon: "pipeline" },
  { href: "/more", label: "Settings", icon: "settings" },
  { href: "/profile", label: "Profile", icon: "profile" },
];

const ALL = [...WORK, ...SETUP];

/** The menu in the side bar on computers. The page you are on is lit up: the closest match wins. */
export function SideNav() {
  const pathname = usePathname();
  const matches = (href: string) => pathname === href || pathname.startsWith(`${href}/`);
  const here = ALL.filter(({ href }) => matches(href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const list = (items: Item[]) => (
    <ul className="flex flex-col gap-0.5">
      {items.map(({ href, label, icon }) => (
        <li key={href}>
          <Link href={href} data-tour={href} aria-current={href === here ? "page" : undefined} className="desk-nav-link">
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
