"use client";

import { useEffect } from "react";

/** Shown inside the app when a page can't be loaded; the menu stays usable. */
export default function AppError({ error, retry }: { error: unknown; retry: () => void }) {
  useEffect(() => {
    console.error(error);
  }, [error]);
  return (
    <div role="alert" className="panel-warn flex animate-fade flex-col gap-2">
      <h1 className="text-[17px] font-extrabold text-warn-600">We couldn&apos;t load this page</h1>
      <p className="text-[15px]">Check that you have data or Wi-Fi, then try again. Nothing you saved is lost.</p>
      <button type="button" onClick={() => retry()} className="btn mt-1 self-start bg-accent-500 text-on-accent">
        Try again
      </button>
    </div>
  );
}
