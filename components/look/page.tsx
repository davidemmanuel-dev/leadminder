import { TopBar } from "@/components/look/top-bar";
import { BackLink } from "@/components/ui/back-link";

type PageProps = {
  /** Left out while loading. */
  business?: string;
  /** Address of the menu item this page is under. */
  current: string;
  back?: { href: string; label: string };
  title: string;
  children: React.ReactNode;
};

/** A page under one of the lists: green bar, way back, title. */
export function Page({ business, current, back, title, children }: PageProps) {
  return (
    <>
      <TopBar current={current} business={business} />
      <main className="mx-auto max-w-[640px] px-4 pt-2 sm:px-6">
        {back && <BackLink href={back.href}>{back.label}</BackLink>}
        <h1 className="look-title flex min-h-11 items-center pb-2 wrap-anywhere">{title}</h1>
        {children}
      </main>
    </>
  );
}
