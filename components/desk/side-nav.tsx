"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useMemo, useSyncExternalStore } from "react";
import { MENU_GROUPS, isPage, isUnder, type MenuEntry, type MenuItem } from "@/components/look/menu";
import { TABS } from "@/components/look/tabs";
import { TourAgain } from "@/components/tour/tour-again";
import { Icon } from "@/components/ui/icon";

/** Which groups were left open, remembered on this device. */
const OPEN_KEY = "lm-menu-open";

// What was left open lives in this device's storage; the server always starts with all closed.
const CHANGED = "lm-menu-open-changed";
function subscribe(onChange: () => void) {
  window.addEventListener("storage", onChange);
  window.addEventListener(CHANGED, onChange);
  return () => {
    window.removeEventListener("storage", onChange);
    window.removeEventListener(CHANGED, onChange);
  };
}
const readSaved = () => localStorage.getItem(OPEN_KEY) ?? "[]";

const MAIN: MenuItem[] = TABS.filter((tab) => tab.href !== "/more");
const PAGES: MenuItem[] = [...MAIN, ...MENU_GROUPS.flatMap((group) => group.items.filter(isPage))];

/**
 * The menu in the side bar on computers: the four places, then the same groups as the More page,
 * each opening with one click. The group of the page you're on opens by itself. The page you are
 * on is lit up: the closest match wins.
 */
export function SideNav() {
  const pathname = usePathname();
  const here = PAGES.filter(({ href }) => isUnder(pathname, href)).sort((a, b) => b.href.length - a.href.length)[0]?.href;
  const hereGroup = MENU_GROUPS.find((group) => group.items.some((item) => isPage(item) && item.href === here))?.id;
  const saved = useSyncExternalStore(subscribe, readSaved, () => "[]");
  const open = useMemo(() => {
    try {
      const ids: unknown = JSON.parse(saved);
      return Array.isArray(ids) ? ids.filter((id): id is string => typeof id === "string") : [];
    } catch {
      return [];
    }
  }, [saved]);

  const toggle = (id: string, isOpen: boolean) => {
    const next = isOpen ? [...new Set([...open, id])] : open.filter((other) => other !== id);
    localStorage.setItem(OPEN_KEY, JSON.stringify(next));
    window.dispatchEvent(new Event(CHANGED));
  };

  const link = ({ href, label, icon }: MenuItem) => (
    <Link href={href} data-tour={href} aria-current={href === here ? "page" : undefined} className="desk-nav-link">
      <Icon name={icon} className="size-[18px] shrink-0" />
      {label}
    </Link>
  );
  const entry = (item: MenuEntry) =>
    isPage(item) ? (
      <li key={item.href}>{link(item)}</li>
    ) : (
      <li key="tour">
        <TourAgain className="desk-nav-link w-full">
          <Icon name={item.icon} className="size-[18px] shrink-0" />
          {item.label}
        </TourAgain>
      </li>
    );

  return (
    <nav aria-label="Main" className="desk-nav">
      <ul className="flex flex-col gap-0.5">
        {MAIN.map((item) => (
          <li key={item.href}>{link(item)}</li>
        ))}
      </ul>
      <div className="desk-nav-groups">
        {MENU_GROUPS.map((group) => (
          <details
            key={group.id}
            className="desk-nav-group"
            open={group.id === hereGroup || open.includes(group.id)}
            onToggle={(event) => {
              const isOpen = event.currentTarget.open;
              // The current page's group is open anyway; only remember what the person chose.
              if (isOpen !== open.includes(group.id) && !(group.id === hereGroup && isOpen)) toggle(group.id, isOpen);
            }}
          >
            <summary className="desk-nav-summary">
              <span className="min-w-0 flex-1">{group.title}</span>
              <Icon name="down" className="fold-arrow size-4 shrink-0" />
            </summary>
            <ul className="flex flex-col gap-0.5 pb-1">{group.items.map(entry)}</ul>
          </details>
        ))}
      </div>
    </nav>
  );
}
