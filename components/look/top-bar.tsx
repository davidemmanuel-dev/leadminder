import Link from "next/link";
import { TABS } from "@/components/look/tabs";
import { Icon } from "@/components/ui/icon";
import { initials } from "@/lib/format/name";

type TopBarProps = {
  /** The business whose initials show on the right. Left out while loading. */
  business?: string;
  /** Address of the menu item you're under. */
  current: string;
  /** Off on Clients, which has a search box of its own. */
  search?: boolean;
  /** One line, such as "Good evening, Tolu. 2 people have been waiting on you." */
  children?: React.ReactNode;
  /** Under that line, such as how much of the day is done. */
  progress?: React.ReactNode;
};

/** The green bar, edge to edge. On computers it also holds the menu. */
export function TopBar({ business, current, search = true, children, progress }: TopBarProps) {
  return (
    <header className="look-header">
      <div className="mx-auto flex max-w-[640px] flex-col gap-3 px-4 lg:max-w-[1144px] pt-[max(16px,env(safe-area-inset-top))] pb-3.5 sm:gap-2 sm:pt-3 sm:px-6 sm:pb-5">
        <div className="flex min-h-11 items-center gap-1.5">
          <Link href="/today" className="look-title mr-auto flex min-h-11 items-center">
            LeadMinder
          </Link>
          <nav aria-label="Main" className="hidden sm:flex">
            {TABS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                aria-current={href === current ? "page" : undefined}
                className="look-body flex min-h-11 items-center rounded-full px-4 font-extrabold text-header-sub hover:text-on-header aria-[current=page]:bg-header-current aria-[current=page]:text-on-header"
              >
                {label}
              </Link>
            ))}
          </nav>
          {search && (
            <Link href="/contacts" aria-label="Search clients" className="flex size-11 items-center justify-center rounded-full">
              <Icon name="search" className="size-[22px]" />
            </Link>
          )}
          {business && (
            <Link href="/more" aria-label={`${business}, your business`} className="-mr-1 flex size-11 items-center justify-center rounded-full">
              <span aria-hidden="true" className="flex size-9 items-center justify-center rounded-full bg-badge text-sm font-black text-on-badge">
                {initials(business)}
              </span>
            </Link>
          )}
        </div>
        {children && <p className="num mx-auto w-full max-w-[592px] text-base not-last:min-h-0 min-h-[45px] sm:min-h-0 leading-[1.4] font-semibold text-header-sub [&_strong]:font-extrabold [&_strong]:text-on-header">{children}</p>}
        {progress && <div className="mx-auto w-full max-w-[592px]">{progress}</div>}
      </div>
    </header>
  );
}
