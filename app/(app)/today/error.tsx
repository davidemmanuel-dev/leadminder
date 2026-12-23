"use client";

import { useEffect } from "react";
import { TopBar } from "@/components/look/top-bar";

/** Shown when the list can't be loaded, such as with no data. The menu stays usable. */
export default function TodayError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <>
      <TopBar current="/today" />
      <main className="mx-auto max-w-[640px] px-4 pt-3.5 sm:px-6">
        <div role="alert" className="panel-warn flex animate-fade flex-col gap-2">
          <h1 className="look-name text-warn-600">We couldn&apos;t load your list</h1>
          <p className="look-body">Check that you have data or Wi-Fi, then try again. Nothing you saved is lost.</p>
          <button type="button" onClick={() => retry()} className="pill pill-main mt-1 self-start">
            Try again
          </button>
        </div>
      </main>
    </>
  );
}
