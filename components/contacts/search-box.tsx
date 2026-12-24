"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useTransition } from "react";
import { Icon } from "@/components/ui/icon";

/** Searches as you type; Enter also works, and so does having no JavaScript. */
export function SearchBox({ q, status }: { q?: string; status?: string }) {
  const router = useRouter();
  const box = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();
  useEffect(() => () => clearTimeout(timer.current), []);

  function search(text: string) {
    clearTimeout(timer.current);
    timer.current = setTimeout(() => {
      const params = new URLSearchParams();
      if (text.trim()) params.set("q", text.trim());
      if (status) params.set("status", status);
      startTransition(() => router.replace(params.size ? `/contacts?${params}` : "/contacts", { scroll: false }));
    }, 300);
  }

  // Words typed while the page was still loading, before anything here was listening.
  const catchUp = useEffectEvent(() => {
    if (box.current && box.current.value !== (q ?? "")) search(box.current.value);
  });
  useEffect(() => catchUp(), []);

  return (
    <form action="/contacts" method="get" role="search" className="relative" aria-busy={pending}>
      {status && <input type="hidden" name="status" value={status} />}
      <Icon name="search" className="pointer-events-none absolute top-[15px] left-4 size-[18px] text-ink-3" />
      <input
        ref={box}
        name="q"
        type="search"
        aria-label="Search clients"
        defaultValue={q}
        onChange={(event) => search(event.target.value)}
        maxLength={100}
        autoComplete="off"
        placeholder="Search by name or business"
        className="field rounded-full border-transparent bg-soft pl-11"
      />
    </form>
  );
}
