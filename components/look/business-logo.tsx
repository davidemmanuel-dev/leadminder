"use client";

import { createContext, useContext } from "react";
import { initials } from "@/lib/format/name";

const Logo = createContext<string | null>(null);

/** Shares the open business's logo link with every bar on the page. */
export function LogoProvider({ url, children }: { url: string | null; children: React.ReactNode }) {
  return <Logo value={url}>{children}</Logo>;
}

/** The business's logo, or its initials on gold when there is none. */
export function BusinessBadge({ name, className = "size-9 text-sm" }: { name: string; className?: string }) {
  const url = useContext(Logo);
  return (
    // The initials are drawn by CSS (data-initials), so they don't count as the words on the button around them.
    <span
      aria-hidden="true"
      data-initials={url ? undefined : initials(name)}
      className={`flex shrink-0 items-center justify-center overflow-hidden rounded-full font-black ${url ? "bg-surface" : "bg-badge text-on-badge"} ${className}`}
    >
      {/* eslint-disable-next-line @next/next/no-img-element -- a short-lived private link, not a static image */}
      {url && <img src={url} alt="" className="size-full object-contain" />}
    </span>
  );
}
