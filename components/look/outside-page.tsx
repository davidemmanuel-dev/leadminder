import Link from "next/link";

type OutsidePageProps = {
  /** Where the name in the bar leads. */
  home?: string;
  /** One link on the right of the bar. */
  action?: React.ReactNode;
  wide?: boolean;
  children: React.ReactNode;
};

/** The green bar and page for people who aren't in a business yet: front page, sign in, setup and invitations. */
export function OutsidePage({ home = "/", action, wide = false, children }: OutsidePageProps) {
  const width = wide ? "max-w-[960px]" : "max-w-[460px]";
  return (
    <>
      <header className="look-header">
        <div className={`mx-auto flex min-h-[68px] items-center justify-between gap-4 px-4 pt-[env(safe-area-inset-top)] sm:px-6 ${width}`}>
          <Link href={home} className="brand-mark flex min-h-11 items-center">
            LeadMinder
          </Link>
          {action}
        </div>
      </header>
      <main id="content" className={`mx-auto w-full animate-fade px-4 pt-8 pb-16 sm:px-6 sm:pt-12 ${width}`}>{children}</main>
      <footer className={`mx-auto w-full px-4 pb-10 sm:px-6 ${width}`}>
        <nav aria-label="Legal" className="flex flex-wrap gap-x-4 gap-y-1 text-sm text-ink-2">
          <Link href="/privacy" className="link">
            Privacy
          </Link>
          <Link href="/terms" className="link">
            Terms
          </Link>
          <Link href="/cookies" className="link">
            Cookies
          </Link>
        </nav>
      </footer>
    </>
  );
}
