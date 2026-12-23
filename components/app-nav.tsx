"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { Icon, type IconName } from "@/components/ui/icon";

const TABS: { href: string; label: string; icon: IconName }[] = [
  { href: "/today", label: "Today", icon: "star" },
  { href: "/contacts", label: "Clients", icon: "clients" },
  { href: "/deals", label: "Deals", icon: "deals" },
  { href: "/more", label: "More", icon: "more" },
];

function isCurrent(pathname: string, href: string) {
  if (href === "/more" && (pathname === "/team" || pathname === "/profile")) return true;
  return pathname === href || pathname.startsWith(`${href}/`);
}

/** Links across the top on wider screens. */
export function TopNav() {
  const pathname = usePathname();
  return (
    <nav aria-label="Main" className="flex gap-1">
      {TABS.map(({ href, label }) => (
        <Link
          key={href}
          href={href}
          aria-current={isCurrent(pathname, href) ? "page" : undefined}
          className="flex min-h-11 items-center rounded-full px-4 text-[15px] font-bold text-ink-2 hover:text-ink aria-[current=page]:bg-accent-50 aria-[current=page]:text-accent-700"
        >
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** The bar near the thumb on phones. Hidden during an import, which has its own button there. */
export function BottomNav() {
  const pathname = usePathname();
  if (pathname === "/contacts/import") return null;
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid min-h-[78px] grid-cols-4 border-t border-line bg-surface pb-[max(10px,env(safe-area-inset-bottom))] sm:hidden"
    >
      {TABS.map(({ href, label, icon }) => {
        const current = isCurrent(pathname, href);
        return (
          <Link
            key={href}
            href={href}
            aria-current={current ? "page" : undefined}
            className="flex flex-col items-center justify-center gap-1 font-small text-xs font-bold text-ink-3 -outline-offset-2 aria-[current=page]:text-accent-500"
          >
            <Icon name={icon} className={`size-6 ${current && icon === "star" ? "fill-current!" : ""}`} weight={icon === "more" ? 3 : 1.9} />
            {label}
          </Link>
        );
      })}
    </nav>
  );
}

/** The round "+" on the main lists. It moves up while a message is showing. */
export function AddClientButton() {
  const pathname = usePathname();
  if (!["/today", "/contacts", "/deals"].includes(pathname)) return null;
  return (
    <Link
      href="/contacts/new"
      aria-label="Add a client"
      data-on={pathname}
      className="fab fixed right-5 bottom-24 z-20 flex size-14 items-center justify-center rounded-full bg-accent-500 text-on-accent shadow-accent sm:right-[max(20px,calc(50%-372px))] sm:bottom-8"
    >
      <Icon name="plus" className="size-6" weight={2.6} />
    </Link>
  );
}
