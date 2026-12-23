"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { TABS } from "@/components/look/tabs";
import { Icon } from "@/components/ui/icon";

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
