"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";

const ITEMS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "star" },
  { href: "/contacts", label: "Clients", icon: "clients" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/quotations", label: "Quotations", icon: "quote" },
  { href: "/team", label: "Team", icon: "team" },
  { href: "/profile", label: "Profile", icon: "profile" },
  { href: "/more", label: "More", icon: "more" },
];

/** The menu in the side bar on computers. The page you are on is lit up. */
export function SideNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main">
      <ul className="flex flex-col gap-0.5">
        {ITEMS.map(({ href, label, icon }) => {
          const here = pathname === href || pathname.startsWith(`${href}/`);
          return (
            <li key={href}>
              <Link href={href} aria-current={here ? "page" : undefined} className="desk-nav-link">
                <Icon name={icon} className="size-[18px] shrink-0" weight={icon === "more" ? 2.25 : 1.75} />
                {label}
              </Link>
            </li>
          );
        })}
      </ul>
    </nav>
  );
}
