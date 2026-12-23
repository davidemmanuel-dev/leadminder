import Link from "next/link";
import { TABS } from "@/components/look/tabs";
import { Icon } from "@/components/ui/icon";

/** The menu near the thumb on phones, with a soft pill behind the page you're on. */
export function BottomMenu({ current }: { current: string }) {
  return (
    <nav
      aria-label="Main"
      className="fixed inset-x-0 bottom-0 z-20 grid min-h-[78px] grid-cols-4 border-t border-line bg-page pb-[max(8px,env(safe-area-inset-bottom))] sm:hidden"
    >
      {TABS.map(({ href, label, icon }) => (
        <Link
          key={href}
          href={href}
          aria-current={href === current ? "page" : undefined}
          className="group flex flex-col items-center justify-center gap-1 font-small text-[13px] font-bold text-ink-2 -outline-offset-2 aria-[current=page]:text-accent-700"
        >
          <span className="flex h-[30px] w-14 items-center justify-center rounded-full group-aria-[current=page]:bg-accent-50">
            <Icon name={icon} className="size-[22px]" weight={icon === "more" ? 3 : 2} />
          </span>
          {label}
        </Link>
      ))}
    </nav>
  );
}

/** The + in the corner: a rounded square, so it stands apart from the round people. */
export function AddButton() {
  return (
    <Link
      href="/contacts/new"
      aria-label="Add a client"
      className="fab fixed right-[18px] bottom-[92px] z-20 flex size-[58px] items-center justify-center rounded-fab bg-accent-500 text-on-accent shadow-accent sm:right-[max(24px,calc(50%-380px))] sm:bottom-8"
    >
      <Icon name="plus" className="size-[26px]" weight={2.4} />
    </Link>
  );
}
