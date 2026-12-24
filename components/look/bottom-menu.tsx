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
      className="fixed inset-x-0 bottom-0 z-20 grid min-h-[86px] grid-cols-4 border-t border-line bg-page pb-[max(8px,env(safe-area-inset-bottom))] sm:hidden"
    >
      {TABS.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className="group flex flex-col items-center justify-center gap-1 text-[13px] font-extrabold text-ink-2 -outline-offset-2 aria-[current=page]:text-green-900"
        >
          <span className="flex h-[30px] w-14 items-center justify-center rounded-full group-aria-[current=page]:bg-green-100">
            <Icon name={icon} className="size-[22px]" weight={icon === "more" ? 3 : 2} />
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

/** The + in the corner: a rounded square, so it stands apart from the round people. */
export function AddButton({ href = "/contacts/new", label = "Add a client" }: { href?: string; label?: string }) {
  const away = useOutOfTheWay();
  return (
    <Link
      href={href}
      aria-label={label}
      data-away={away ? "" : undefined}
      className="fab fixed right-[18px] bottom-[92px] z-20 flex size-[58px] items-center justify-center rounded-fab bg-plus text-on-header shadow-lift sm:right-[max(24px,calc(50%-380px))] sm:bottom-8"
    >
      <Icon name="plus" className="size-[26px]" />
    </Link>
  );
}
