"use client";

import { useId, useState, type ReactNode } from "react";
import { Icon } from "@/components/ui/icon";

type PhoneFoldProps = {
  /** The button text on phones, such as "More details". */
  label: string;
  /** A short line under the button saying what is inside now. */
  summary?: ReactNode;
  /** Start open, for example when a field inside has an error. */
  open?: boolean;
  children: ReactNode;
};

/**
 * Folded away on phones and tablets so the page stays short; always open on
 * computers, where there is room. The fields stay in the form either way, so
 * saving sends them even while folded.
 */
export function PhoneFold({ label, summary, open: startOpen = false, children }: PhoneFoldProps) {
  const [chosen, setOpen] = useState(false);
  // A field with an error inside keeps it open, also after a save comes back.
  const open = chosen || startOpen;
  const id = useId();

  return (
    <div>
      <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="fold-button lg:hidden">
        <span className="flex min-w-0 flex-col items-start text-left">
          <span>{label}</span>
          {summary && !open && <span className="small num font-semibold text-ink-2">{summary}</span>}
        </span>
        <Icon name="down" className={`size-[18px] shrink-0 transition-[rotate] ${open ? "rotate-180" : ""}`} />
      </button>
      <div id={id} className={open ? "pt-2" : "hidden lg:block"}>
        {children}
      </div>
    </div>
  );
}
