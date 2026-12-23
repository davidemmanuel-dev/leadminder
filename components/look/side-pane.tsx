"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import { useEffect, useState } from "react";
import { PersonAvatar } from "@/components/look/person";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import type { SideList } from "@/lib/side-list";

const WORDS = {
  contacts: { label: "Clients", search: "Find a client", all: "clients" },
  deals: { label: "Deals", search: "Find a deal", all: "deals" },
};

/** On a computer, the list stays beside the open client or deal, like WhatsApp Web. */
export function SidePane({ list, openId }: { list: keyof typeof WORDS; openId: string }) {
  const pathname = usePathname();
  const [data, setData] = useState<SideList | "failed" | null>(null);
  const [search, setSearch] = useState("");
  const { label, search: searchLabel, all } = WORDS[list];

  useEffect(() => {
    const wide = matchMedia("(min-width: 1024px)");
    const stop = new AbortController();
    async function load() {
      if (!wide.matches) return;
      try {
        const answer = await fetch(`/${list}/side`, { signal: stop.signal });
        setData((await answer.json()) as SideList);
      } catch {
        // Offline or signed out: keep the list we have. The page itself says what is wrong.
        if (!stop.signal.aborted) setData((now) => now ?? "failed");
      }
    }
    load();
    wide.addEventListener("change", load);
    return () => {
      stop.abort();
      wide.removeEventListener("change", load);
    };
    // Again on every page, so changes made there show here.
  }, [list, pathname]);

  const words = search.trim().toLowerCase();
  const loaded = data !== null && data !== "failed" ? data : null;
  const rows = loaded?.rows.filter((row) => row.search.toLowerCase().includes(words)) ?? [];

  return (
    <aside aria-label={label} className="split-pane hidden pr-3 pb-6 lg:block">
      <div className="sticky top-0 z-[1] bg-page py-3">
        <Icon name="search" className="pointer-events-none absolute top-[29px] left-4 size-[18px] text-ink-3" />
        <input type="search" aria-label={searchLabel} placeholder={searchLabel} value={search} onChange={(event) => setSearch(event.target.value)} className="field rounded-full border-transparent bg-soft pl-11" />
      </div>
      {data === null && <ListSkeleton label={`Loading your ${all}`} avatars />}
      <ul>
        {rows.map((row) => (
          <li key={row.id}>
            <Link
              href={`/${list}/${row.id}`}
              aria-current={row.id === openId ? "page" : undefined}
              className="flex items-center gap-3 rounded-card px-3 py-2.5 -outline-offset-2 hover:bg-green-50 aria-[current=page]:bg-green-100"
            >
              <PersonAvatar id={row.personId} name={row.name} />
              <span className="min-w-0 flex-1">
                <span className="flex items-baseline justify-between gap-2">
                  <span className="look-name min-w-0 truncate">{row.title}</span>
                  {row.when && <span className={`num shrink-0 text-[13px] font-extrabold ${row.late ? "text-clay-900" : "text-ink-2"}`}>{row.when}</span>}
                </span>
                <span className="look-body num block truncate text-ink-2">{row.note}</span>
              </span>
            </Link>
          </li>
        ))}
      </ul>
      {loaded && rows.length === 0 && <p className="look-body px-3 py-2 text-ink-2 wrap-anywhere">No one here matches “{search.trim()}”.</p>}
      {(data === "failed" || (loaded && (loaded.total > loaded.rows.length || words))) && (
        <Link href={list === "contacts" && words ? `/contacts?q=${encodeURIComponent(search.trim())}` : `/${list}`} className="link flex min-h-11 items-center px-3 text-[15px]">
          {words && list === "contacts" ? "Search all clients" : `See all ${all}`}
        </Link>
      )}
    </aside>
  );
}
