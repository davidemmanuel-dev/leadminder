"use client";

import { useId } from "react";
import { PersonSummary, ROW, type PersonSummaryProps } from "@/components/look/person";

export type ClientRowProps = Omit<PersonSummaryProps, "full"> & {
  open: boolean;
  onToggle: () => void;
  /** Slides the row away, then calls onLeft if given. */
  leaving?: boolean;
  onLeft?: () => void;
  /** The buttons that show when the row is open. */
  children: React.ReactNode;
};

/** One person, like a chat in WhatsApp. Tapping opens the buttons in place. */
export function ClientRow({ open, onToggle, leaving = false, onLeft, children, ...person }: ClientRowProps) {
  const panel = useId();
  return (
    <li
      inert={leaving}
      className={`sm:rounded-card ${open ? "bg-selected" : ""} ${leaving ? "animate-leave motion-reduce:hidden" : ""}`}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onLeft?.();
      }}
    >
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={open ? panel : undefined} className={ROW}>
        <PersonSummary {...person} full={open} />
      </button>
      {open && (
        <div id={panel} className="flex animate-open flex-wrap gap-2 pt-0.5 pr-4 pb-3.5 pl-[78px] sm:pl-[86px]">
          {children}
        </div>
      )}
    </li>
  );
}
