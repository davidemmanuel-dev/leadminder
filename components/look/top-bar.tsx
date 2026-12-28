import Link from "next/link";
import { TABS } from "@/components/look/tabs";
import { Icon } from "@/components/ui/icon";
import { BusinessBadge } from "@/components/look/business-logo";

type TopBarProps = {
  /** The business whose logo (or initials) shows on the right. Left out while loading. */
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

/** The black bar, edge to edge, on phones and tablets; on tablets it also holds the menu. Computers use the side bar (components/desk/side-bar.tsx). */
export function TopBar({ business, current, search = true, children, progress }: TopBarProps) {
  return (
    <header className="look-header lg:hidden">
      <div className={`mx-auto flex max-w-[640px] flex-col gap-3 px-4 pt-[max(16px,env(safe-area-inset-top))] pb-3.5 sm:gap-2 sm:pt-3 sm:px-6 sm:pb-5`}>
        <div className="flex min-h-11 items-center gap-1.5">
          <Link href="/today" className="brand-mark mr-auto flex min-h-11 items-center">
            LeadMinder
          </Link>
          <nav aria-label="Main" className="hidden sm:flex">
            {TABS.map(({ href, label }) => (
              <Link
                key={href}
                href={href}
                data-tour={href}
                aria-current={href === current ? "page" : undefined}
                className="look-body flex min-h-11 items-center rounded-full px-2.5 md:px-4 font-extrabold text-header-sub hover:text-on-header aria-[current=page]:bg-header-current aria-[current=page]:text-on-header-current"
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
            <Link href="/more/business" aria-label={`${business}: business details`} className="-mr-1 flex size-11 items-center justify-center rounded-full">
              <BusinessBadge name={business} />
            </Link>
          )}
        </div>
        {children && <p className="num mx-auto w-full max-w-[592px] text-base not-last:min-h-0 min-h-[45px] sm:min-h-0 leading-[1.4] font-semibold text-header-sub [&_strong]:font-extrabold [&_strong]:text-on-header">{children}</p>}
        {progress && <div className="mx-auto w-full max-w-[592px]">{progress}</div>}
      </div>
    </header>
  );
}
