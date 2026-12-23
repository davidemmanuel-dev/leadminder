"use client";

import { useEffect } from "react";

/**
 * Sends the visitor to another page with a full page load. Use it instead of
 * redirect() when a page sends people away for a reason that can change later.
 * Next.js keeps earlier pages in memory, and a page that called redirect()
 * would send them away again, even after the reason is gone.
 */
export function OpenPage({ href, children }: { href: string; children: React.ReactNode }) {
  useEffect(() => {
    window.location.replace(href);
  }, [href]);
  return children;
}
