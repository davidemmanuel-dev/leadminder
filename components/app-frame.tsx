"use client";

import { usePathname } from "next/navigation";
import { WonHost } from "@/components/deals/won-sheet";
import { AddButton, BottomMenu } from "@/components/look/bottom-menu";
import { hidesMenu, isList, openItem, tabOf } from "@/components/look/screens";
import { SidePane } from "@/components/look/side-pane";
import { ToastHost } from "@/components/ui/toast";

/** The menu around every signed-in page. Pages bring their own green bar and <main id="content">. */
export function AppFrame({ children }: { children: React.ReactNode }) {
  const pathname = usePathname();
  const item = openItem(pathname);
  // Their Save button sits at the very bottom.
  const adding = pathname === "/contacts/new" || pathname === "/deals/new";
  return (
    <div className={`min-h-svh ${item ? "split" : ""}`}>
      <div className={adding ? "" : "pb-44 sm:pb-28"}>{children}</div>
      {item && <SidePane key={item.list} list={item.list} openId={item.id} />}
      {isList(pathname) && (pathname === "/deals" ? <AddButton href="/deals/new" label="Add a deal" /> : <AddButton />)}
      <ToastHost />
      <WonHost />
      {!hidesMenu(pathname) && <BottomMenu current={tabOf(pathname)} />}
    </div>
  );
}
