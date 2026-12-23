"use client";

import { useId } from "react";
import { initials } from "@/lib/format/name";

export const WHEN_COLOURS = { late: "text-warn-600", today: "text-accent-700", soon: "text-ink-2" };

const LABELS = {
  lead: { text: "New lead", dot: "bg-(--dot-lead)" },
  customer: { text: "Customer", dot: "bg-(--dot-paid)" },
  inactive: { text: "Inactive", dot: "bg-ink-3" },
  waiting: { text: "Waiting on payment", dot: "bg-(--dot-waiting)" },
  paid: { text: "Paid", dot: "bg-(--dot-paid)" },
};

const TINTS = [
  "bg-(--terracotta) text-(--on-terracotta)",
  "bg-(--leaf) text-(--on-leaf)",
  "bg-(--plum) text-(--on-plum)",
  "bg-(--honey) text-(--on-honey)",
];

/** Someone's initials. The colour comes from their id, so it never changes. */
export function PersonAvatar({ id, name }: { id: string; name: string }) {
  const tint = TINTS[Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % TINTS.length];
  return (
    <span aria-hidden="true" className={`flex size-[50px] shrink-0 items-center justify-center rounded-full text-[17px] font-black ${tint}`}>
      {initials(name)}
    </span>
  );
}

export type ClientRowProps = {
  id: string;
  name: string;
  /** What to do next. */
  what: string;
  when: string;
  due: keyof typeof WHEN_COLOURS;
  label: keyof typeof LABELS;
  /** Said after the label, such as "for Bola". */
  note?: string;
  open: boolean;
  onToggle: () => void;
  /** Slides the row away, then calls onLeft if given. */
  leaving?: boolean;
  onLeft?: () => void;
  /** The buttons that show when the row is open. */
  children: React.ReactNode;
};

/** One person, like a chat in WhatsApp. Tapping opens the buttons in place. */
export function ClientRow({ id, name, what, when, due, label, note, open, onToggle, leaving = false, onLeft, children }: ClientRowProps) {
  const panel = useId();
  return (
    <li
      inert={leaving}
      className={`sm:rounded-card ${open ? "bg-selected" : ""} ${leaving ? "animate-leave motion-reduce:hidden" : ""}`}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onLeft?.();
      }}
    >
      <button
        type="button"
        onClick={onToggle}
        aria-expanded={open}
        aria-controls={open ? panel : undefined}
        className="flex w-full items-center gap-3 px-4 py-2.5 text-left whitespace-normal -outline-offset-2 hover:bg-selected sm:rounded-card sm:px-6"
      >
        <PersonAvatar id={id} name={name} />
        <span className="flex min-w-0 flex-1 flex-col gap-0.5">
          <span className="flex items-baseline justify-between gap-2">
            <span className="look-name min-w-0">{name}</span>
            <span className={`small num shrink-0 font-bold ${WHEN_COLOURS[due]}`}>{when}</span>
          </span>
          <span className={`look-body text-ink-2 wrap-anywhere ${open ? "" : "line-clamp-2"}`}>{what}</span>
          <span className="small flex items-center gap-1.5 font-semibold text-ink-2">
            <span aria-hidden="true" className={`size-[9px] shrink-0 rounded-full ${LABELS[label].dot}`} />
            {LABELS[label].text}
            {note && ` · ${note}`}
          </span>
        </span>
      </button>
      {open && (
        <div id={panel} className="flex animate-open flex-wrap gap-2 pt-0.5 pr-4 pb-3.5 pl-[78px] sm:pl-[86px]">
          {children}
        </div>
      )}
    </li>
  );
}
