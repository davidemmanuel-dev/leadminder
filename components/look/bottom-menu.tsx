"use client";

import Link from "next/link";
import { useEffect, useState } from "react";
import { TABS } from "@/components/look/tabs";
import { Icon } from "@/components/ui/icon";

/** The menu near the thumb on phones, with a soft pill behind the page you're on. */
export function BottomMenu({ current }: { current: string }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid min-h-[86px] grid-cols-5 border-t border-line bg-page pb-[max(8px,env(safe-area-inset-bottom))] sm:hidden"
    >
      {TABS.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          data-tour={href}
          aria-current={href === current ? "page" : undefined}
          className="group flex flex-col items-center justify-center gap-1 text-[12px] font-extrabold text-ink-2 -outline-offset-2 aria-[current=page]:text-green-900"
        >
          <span className="flex h-[30px] w-12 items-center justify-center rounded-full group-aria-[current=page]:bg-green-100">
            <Icon name={icon} className="size-[22px]"  />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** True while scrolling down, so the + is out of the way of what you are reading. Scrolling up brings it back. */
function useOutOfTheWay() {
  const [away, setAway] = useState(false);
  useEffect(() => {
    let last = window.scrollY;
    function onScroll() {
      const now = Math.max(0, window.scrollY);
      if (Math.abs(now - last) < 8 && now > 8) return; // A resting thumb still moves a little.
      setAway(now > last && now > 8);
      last = now;
    }
    window.addEventListener("scroll", onScroll, { passive: true });
    return () => window.removeEventListener("scroll", onScroll);
  }, []);
  return away;
}

const MORE = [
  { href: "/contacts/new", label: "New client", icon: "clients" },
  { href: "/deals/new", label: "New deal", icon: "deals" },
  { href: "/contacts/import", label: "Add many clients", icon: "import" },
] as const;

/**
 * The + in the corner: a rounded square, so it stands apart from the round people.
 * On computers, pointing at it stretches out the other things you can add.
 */
export function AddButton({ href = "/contacts/new", label = "Add a client" }: { href?: string; label?: string }) {
  const away = useOutOfTheWay();
  return (
    <div role="region" aria-label="Add" data-away={away ? "" : undefined} className="fab quick-add fixed right-[18px] bottom-[92px] z-20 sm:right-[max(24px,calc(50%-380px))] sm:bottom-8">
      <ul aria-label="Add something else" className="quick-add-menu">
        {MORE.filter((item) => item.href !== href).map((item, i) => (
          <li key={item.href} style={{ "--i": i } as React.CSSProperties}>
            <Link href={item.href} className="pill">
              <Icon name={item.icon} className="size-4" />
              {item.label}
            </Link>
          </li>
        ))}
      </ul>
      <Link href={href} aria-label={label} data-tour="add" className="flex size-[58px] items-center justify-center rounded-fab bg-green-700 text-on-green shadow-lift">
        <Icon name="plus" className="quick-add-plus size-[26px]" />
      </Link>
    </div>
  );
}
