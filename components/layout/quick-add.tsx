"use client";

import { KanbanSquare, Plus, UserPlus } from "lucide-react";
import Link from "next/link";
import { useEffect, useRef, useState } from "react";

const ITEMS = [
  { href: "/deals/new", label: "Add deal", icon: KanbanSquare },
  { href: "/contacts/new", label: "Add contact", icon: UserPlus },
];

/**
 * Animation 5, gooey plus reveal: a round + button in the corner. Opening it
 * stretches the options out of it like liquid (an SVG "goo" filter blends the
 * circles while they move). Escape or a click elsewhere closes it.
 */
export function QuickAdd() {
  const [open, setOpen] = useState(false);
  const root = useRef<HTMLDivElement>(null);

  useEffect(() => {
    if (!open) return;
    const onKey = (event: KeyboardEvent) => event.key === "Escape" && setOpen(false);
    const onClick = (event: MouseEvent) => !root.current?.contains(event.target as Node) && setOpen(false);
    document.addEventListener("keydown", onKey);
    document.addEventListener("mousedown", onClick);
    return () => {
      document.removeEventListener("keydown", onKey);
      document.removeEventListener("mousedown", onClick);
    };
  }, [open]);

  return (
    <div ref={root} className="fixed right-4 bottom-4 z-40 sm:right-6 sm:bottom-6">
      <svg aria-hidden="true" className="absolute size-0">
        <filter id="lm-goo">
          <feGaussianBlur in="SourceGraphic" stdDeviation="6" result="blur" />
          <feColorMatrix in="blur" values="1 0 0 0 0  0 1 0 0 0  0 0 1 0 0  0 0 0 20 -9" result="goo" />
          <feComposite in="SourceGraphic" in2="goo" operator="atop" />
        </filter>
      </svg>
      {/* The blobs that melt together while moving. */}
      <div aria-hidden="true" className="lm-goo pointer-events-none absolute right-0 bottom-0 size-14">
        {ITEMS.map((item, i) => (
          <span
            key={item.href}
            className="lm-quick-item absolute right-1 bottom-1 size-12 rounded-full bg-primary"
            style={{ transform: open ? `translateY(-${(i + 1) * 60}px)` : "none" }}
          />
        ))}
        <span className="absolute right-0 bottom-0 size-14 rounded-full bg-primary" />
      </div>
      {/* The real, clickable controls on top. */}
      <div id="quick-add-menu" inert={!open} aria-hidden={!open} className="absolute right-1 bottom-1">
        {ITEMS.map(({ href, label, icon: Icon }, i) => (
          <Link
            key={href}
            href={href}
            onClick={() => setOpen(false)}
            aria-label={label}
            title={label}
            className="lm-quick-item group absolute right-0 bottom-0 grid size-12 place-items-center rounded-full text-primary-ink focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
            style={{ transform: open ? `translateY(-${(i + 1) * 60}px)` : "none", opacity: open ? 1 : 0 }}
          >
            <Icon aria-hidden="true" className="size-5" />
            <span className="pointer-events-none absolute right-14 rounded-md bg-primary px-2 py-1 text-xs font-medium whitespace-nowrap text-primary-ink opacity-0 transition-opacity group-hover:opacity-100 group-focus-visible:opacity-100">
              {label}
            </span>
          </Link>
        ))}
      </div>
      <button
        type="button"
        onClick={() => setOpen((v) => !v)}
        aria-expanded={open}
        aria-controls="quick-add-menu"
        aria-label={open ? "Close quick add" : "Quick add"}
        className="relative grid size-14 place-items-center rounded-full text-primary-ink shadow-lg shadow-black/20 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-accent"
      >
        <Plus aria-hidden="true" className={`size-6 transition-transform duration-300 ease-(--ease-spring) ${open ? "rotate-45" : ""}`} />
      </button>
    </div>
  );
}
