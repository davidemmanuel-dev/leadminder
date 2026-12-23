"use client";

import { usePathname } from "next/navigation";
import { AddClientButton, BottomNav, TopNav } from "@/components/app-nav";
import { Brand } from "@/components/brand";
import { AddButton, BottomMenu } from "@/components/look/bottom-menu";
import { hasNewLook, tabOf } from "@/components/look/screens";
import { ToastHost } from "@/components/ui/toast";

/** The menus around every signed-in page, in the look that page has. */
export function AppFrame({ page, children }: { page: string; children: React.ReactNode }) {
  const pathname = usePathname();
  const isNew = hasNewLook(pathname);
  // One tree for both looks: Next.js keeps visited pages in memory, and must find them in the same place.
  return (
    <div data-look={isNew ? "new" : undefined} className="min-h-svh">
      {!isNew && (
        <header className="hidden sm:block">
          <div className="mx-auto flex max-w-[604px] items-center justify-between gap-6 px-[22px] pt-5">
            <Brand href="/today" />
            <TopNav />
          </div>
        </header>
      )}
      <div key="page" role={isNew ? undefined : "main"} className={isNew ? "pb-44 sm:pb-28" : page}>
        {children}
      </div>
      {isNew ? tabOf(pathname) === pathname && <AddButton /> : <AddClientButton />}
      <ToastHost key="toast" />
      {isNew ? <BottomMenu current={tabOf(pathname)} /> : <BottomNav />}
    </div>
  );
}
