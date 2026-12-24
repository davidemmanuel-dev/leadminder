"use client";

import { usePathname } from "next/navigation";
import { useEffect } from "react";
import { tabOf } from "@/components/look/screens";
import { TopBar } from "@/components/look/top-bar";

/** Shown inside the app when a page can't be loaded, such as with no data; the menu stays usable. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  const pathname = usePathname();
  useEffect(() => {
    console.error(error);
  }, [error]);

  const message = (
    <div role="alert" className="panel-warn flex animate-fade flex-col gap-2">
      <h1 className="text-[17px] font-extrabold text-clay-900">We couldn&apos;t load {pathname === "/today" ? "your list" : pathname === "/contacts" ? "your clients" : pathname === "/deals" ? "your deals" : pathname === "/quotations" ? "your quotations" : "this page"}</h1>
      <p className="text-[15px]">Check that you have data or Wi-Fi, then try again. Nothing you saved is lost.</p>
      <button type="button" onClick={() => retry()} className="pill pill-main mt-1 min-h-11 self-start px-5">
        Try again
      </button>
    </div>
  );
  return (
    <>
      <TopBar current={tabOf(pathname)} />
      <main id="content" className="mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6">{message}</main>
    </>
  );
}
