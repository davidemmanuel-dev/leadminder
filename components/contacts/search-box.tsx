"use client";

import { useRouter } from "next/navigation";
import { useEffect, useEffectEvent, useRef, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";

/**
 * Searches as you type; Enter also works, and so does having no JavaScript.
 * The clear button lets the words drift up and fade (CSS: .drift) before the
 * list resets; with reduced motion it clears at once.
 */
export function SearchBox({ q, status }: { q?: string; status?: string }) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const timer = useRef<ReturnType<typeof setTimeout>>(undefined);
  const [pending, startTransition] = useTransition();
  // The box keeps its own words, so none are lost while the page loads. This copy is for the clear button.
  const [text, setText] = useState(q ?? "");
  const [leaving, setLeaving] = useState<string | null>(null);
  useEffect(() => () => clearTimeout(timer.current), []);

  function go(value: string) {
    const params = new URLSearchParams();
    if (value.trim()) params.set("q", value.trim());
    if (status) params.set("status", status);
    startTransition(() => router.replace(params.size ? `/contacts?${params}` : "/contacts", { scroll: false }));
  }

  function search(value: string) {
    setText(value);
    setLeaving(null); // Typing again: the old words stop fading.
    clearTimeout(timer.current);
    timer.current = setTimeout(() => go(value), 300);
  }

  function clear() {
    clearTimeout(timer.current);
    const words = text;
    setText("");
    if (input.current) input.current.value = "";
    input.current?.focus();
    const calm = window.matchMedia("(prefers-reduced-motion: reduce)").matches;
    if (calm) return go("");
    setLeaving(words);
  }

  /** The list resets once the last word has drifted away. */
  function wordsGone() {
    setLeaving(null);
    go("");
  }

  // Words typed while the page was still loading, before anything here was listening.
  const catchUp = useEffectEvent(() => {
    if (input.current && input.current.value !== (q ?? "")) search(input.current.value);
  });
  useEffect(() => catchUp(), []);

  return (
    <form action="/contacts" method="get" role="search" className="relative" aria-busy={pending}>
      {status && <input type="hidden" name="status" value={status} />}
      <Icon name="search" className="pointer-events-none absolute top-[15px] left-4 size-[18px] text-ink-3" />
      <input
        ref={input}
        name="q"
        type="search"
        aria-label="Search clients"
        defaultValue={q}
        onChange={(event) => search(event.target.value)}
        maxLength={100}
        autoComplete="off"
        placeholder={leaving ? "" : "Search by name or business"}
        className="field rounded-full border-transparent bg-soft pr-12 pl-11 [&::-webkit-search-cancel-button]:hidden"
      />
      {leaving && (
        <span aria-hidden="true" className="look-body pointer-events-none absolute inset-y-0 left-11 flex items-center overflow-hidden text-ink">
          {leaving.split(/(\s+)/).map((word, i, all) => (
            <span
              key={i}
              className="drift"
              style={{ "--i": Math.floor(i / 2) } as React.CSSProperties}
              onAnimationEnd={i === all.length - 1 ? wordsGone : undefined}
            >
              {word}
            </span>
          ))}
        </span>
      )}
      {text && !leaving && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear"
          className="absolute top-1/2 right-1 grid size-11 -translate-y-1/2 place-items-center rounded-full text-ink-3 hover:text-ink"
        >
          <svg viewBox="0 0 24 24" aria-hidden="true" className="size-[18px] fill-none stroke-current" strokeWidth={2} strokeLinecap="round">
            <path d="M6 6l12 12M18 6 6 18" vectorEffect="non-scaling-stroke" />
          </svg>
        </button>
      )}
    </form>
  );
}
