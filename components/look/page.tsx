import { TopBar } from "@/components/look/top-bar";
import { BackLink } from "@/components/ui/back-link";
import { TitleTip } from "@/components/ui/title-tip";

type PageProps = {
  /** Left out while loading. */
  business?: string;
  /** Address of the menu item this page is under. */
  current: string;
  back?: { href: string; label: string };
  title: string;
  /** A short explanation behind a ? next to the title. */
  tip?: string;
  children: React.ReactNode;
};

/** A page under one of the lists: green bar, way back, title. */
export function Page({ business, current, back, title, tip, children }: PageProps) {
  return (
    <>
      <TopBar current={current} business={business} />
      <main id="content" className="mx-auto max-w-[640px] px-4 pt-2 sm:px-6">
        {back && <BackLink href={back.href}>{back.label}</BackLink>}
        {tip ? (
          <div className="pb-2">
            <TitleTip title={title} tip={tip} />
          </div>
        ) : (
          <h1 className="look-title flex min-h-11 items-center pb-2 wrap-anywhere">{title}</h1>
        )}
        {children}
      </main>
    </>
  );
}
