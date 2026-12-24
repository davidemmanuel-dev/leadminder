"use client";

import { useOffline } from "next/offline";
import { useEffect } from "react";

/** Says why nothing is loading. Next.js finishes whatever was tapped or saved once the connection is back. */
export function OfflineNotice() {
  const offline = useOffline();
  // Keeps one page, public/offline.html, for when LeadMinder is refreshed without a connection.
  useEffect(() => {
    if (process.env.NODE_ENV === "production") navigator.serviceWorker?.register("/sw.js", { updateViaCache: "none" }).catch(() => {});
  }, []);
  return (
    <div role="status" className="sticky top-0 z-40">
      {offline && (
        <p className="animate-fade bg-toast px-4 pt-[max(10px,env(safe-area-inset-top))] pb-2.5 text-center text-sm font-bold text-on-toast">
          You&apos;re offline. Keep this page open and we&apos;ll carry on when you&apos;re back.
        </p>
      )}
    </div>
  );
}
