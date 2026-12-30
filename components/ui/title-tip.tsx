"use client";

import { useId, useState } from "react";
import { WatchHow } from "@/components/help/watch-how";
import { Icon } from "@/components/ui/icon";

/** A page title with a small ? beside it. Tapping it opens a short, plain explanation of the page under the title. */
export function TitleTip({ title, tip, className = "look-title" }: { title: React.ReactNode; tip: string; className?: string }) {
  const [open, setOpen] = useState(false);
  const id = useId();
  return (
    <div>
      <div className="flex min-h-11 flex-wrap items-center gap-1">
        <h1 className={`${className} min-w-0 wrap-anywhere`}>{title}</h1>
        <button type="button" aria-expanded={open} aria-controls={id} onClick={() => setOpen(!open)} className="tip-button">
          <Icon name="help" className="size-[18px]" />
          <span className="sr-only">What is this page?</span>
        </button>
        <WatchHow />
      </div>
      <div id={id} hidden={!open} className="tip-panel">
        <p className="look-body">{tip}</p>
        <button type="button" onClick={() => setOpen(false)} className="link min-h-11 text-sm">
          Got it
        </button>
      </div>
    </div>
  );
}
