"use client";

import { useId } from "react";
import { Icon } from "@/components/ui/icon";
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
      className={`relative sm:rounded-card ${open ? "bg-green-50" : ""} ${leaving ? "animate-leave motion-reduce:hidden" : ""}`}
      onAnimationEnd={(event) => {
        if (leaving && event.target === event.currentTarget) onLeft?.();
      }}
    >
      {leaving && (
        <span aria-hidden="true" className="absolute top-2.5 left-4 z-10 flex size-[50px] animate-tick items-center justify-center rounded-full bg-green-500 text-on-green sm:left-6">
          <Icon name="tick" className="draw size-6" weight={3} />
        </span>
      )}
      <button type="button" onClick={onToggle} aria-expanded={open} aria-controls={open ? panel : undefined} className={ROW}>
        <PersonSummary {...person} full={open} />
      </button>
      {open && (
        <div id={panel} className="flex animate-open flex-wrap gap-2 pt-0.5 pr-4 pb-3.5 pl-[78px] max-[359px]:pl-4 sm:pl-[86px]">
          {children}
        </div>
      )}
    </li>
  );
}
