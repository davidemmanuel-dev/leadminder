"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { hasNewLook, tabOf } from "@/components/look/screens";
import { TopBar } from "@/components/look/top-bar";

/** Shown inside the app when a page can't be loaded, such as with no data; the menu stays usable. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    console.error(error);
  }, [error]);

  const message = (
    <div role="alert" className="panel-warn flex animate-fade flex-col gap-2">
      <h1 className="text-[17px] font-extrabold text-warn-600">We couldn&apos;t load {pathname === "/today" ? "your list" : pathname === "/contacts" ? "your clients" : pathname === "/deals" ? "your deals" : "this page"}</h1>
      <p className="text-[15px]">Check that you have data or Wi-Fi, then try again. Nothing you saved is lost.</p>
      <button type="button" onClick={() => retry()} className="btn mt-1 self-start bg-accent-500 text-on-accent">
        Try again
      </button>
    </div>
  );
  if (!hasNewLook(pathname)) return message;
  return (
    <>
      <TopBar current={tabOf(pathname)} />
      <main className="mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6">{message}</main>
    </>
  );
}
