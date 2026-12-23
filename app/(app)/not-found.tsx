"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { hasNewLook, tabOf } from "@/components/look/screens";
import { TABS } from "@/components/look/tabs";
import { TopBar } from "@/components/look/top-bar";

/** Shown for anything deleted, or that belongs to another business. */
export default function NotFound() {
  const pathname = usePathname();
  const tab = tabOf(pathname);

  const message = (
    <div className="flex animate-fade flex-col items-start gap-2">
      <h1 className="text-[22px] leading-tight font-extrabold">This page could not be found.</h1>
      <p className="text-[15px] text-ink-2">It may have been deleted, or it belongs to another business.</p>
      <Link href={tab} className="btn mt-1 bg-accent-500 text-on-accent">
        Go to {TABS.find(({ href }) => href === tab)?.label}
      </Link>
    </div>
  );
  if (!hasNewLook(pathname)) return message;
  return (
    <>
      <TopBar current={tab} />
      <main className="mx-auto max-w-[640px] px-4 pt-6 sm:px-6">{message}</main>
    </>
  );
}
