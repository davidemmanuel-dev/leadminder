"use client";

import { Search, X } from "lucide-react";
import { useRouter } from "next/navigation";
import { useRef, useState } from "react";

type SearchBoxProps = {
  id: string;
  label: string;
  defaultValue?: string;
  placeholder: string;
  /** Where clearing goes (the same list without the search). */
  clearHref: string;
};

/**
 * The search field. Animation 11, input clear with dissolve: pressing the ×
 * makes each word blur away (with a soft shadow under it) before the list
 * resets. Works as a plain form without JavaScript.
 */
export function SearchBox({ id, label, defaultValue = "", placeholder, clearHref }: SearchBoxProps) {
  const router = useRouter();
  const input = useRef<HTMLInputElement>(null);
  const [value, setValue] = useState(defaultValue);
  const [dissolving, setDissolving] = useState<string | null>(null);

  function clear() {
    const words = value;
    setDissolving(words);
    setValue("");
    const delay = matchMedia("(prefers-reduced-motion: reduce)").matches ? 0 : 380 + words.split(/\s+/).length * 50;
    window.setTimeout(() => {
      setDissolving(null);
      input.current?.focus();
      router.push(clearHref);
    }, delay);
  }

  return (
    <div className="relative min-w-0 flex-1">
      <label htmlFor={id} className="sr-only">
        {label}
      </label>
      <Search aria-hidden="true" className="pointer-events-none absolute top-1/2 left-3 size-4 -translate-y-1/2 text-faint" />
      <input
        ref={input}
        id={id}
        name="q"
        type="search"
        value={value}
        onChange={(event) => setValue(event.target.value)}
        maxLength={100}
        placeholder={dissolving ? "" : placeholder}
        className="w-full rounded-lg border border-line-strong bg-surface py-2 pr-9 pl-9 text-ink placeholder:text-faint focus:border-accent focus-visible:ring-2 focus-visible:ring-accent [&::-webkit-search-cancel-button]:hidden"
      />
      {dissolving && (
        <span aria-hidden="true" className="pointer-events-none absolute inset-y-0 left-9 flex items-center text-ink">
          {dissolving.split(/(\s+)/).map((word, i) => (
            <span key={i} className="lm-dissolve-word" style={{ "--i": i } as React.CSSProperties}>
              {word}
            </span>
          ))}
        </span>
      )}
      {value && !dissolving && (
        <button
          type="button"
          onClick={clear}
          aria-label="Clear"
          title="Clear search"
          className="absolute top-1/2 right-2 grid size-6 -translate-y-1/2 place-items-center rounded-full text-faint hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <X aria-hidden="true" className="size-3.5" />
        </button>
      )}
    </div>
  );
}
