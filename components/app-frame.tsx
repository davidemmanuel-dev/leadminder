"use client";

import { usePathname } from "next/navigation";
import { AddButton, BottomMenu } from "@/components/look/bottom-menu";
import { hidesMenu, isList, tabOf } from "@/components/look/screens";
import { ToastHost } from "@/components/ui/toast";

/** The menu around every signed-in page. Pages bring their own green bar and <main>. */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  return (
    <div className="min-h-svh">
      <div className="pb-44 sm:pb-28">{children}</div>
      {isList(pathname) && <AddButton />}
      <ToastHost />
      {!hidesMenu(pathname) && <BottomMenu current={tabOf(pathname)} />}
    </div>
  );
}
