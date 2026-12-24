"use client";

import { useSyncExternalStore } from "react";
import { TEXT_SIZE_KEY, TEXT_SIZES } from "@/components/theme-script";

type TextSize = (typeof TEXT_SIZES)[number];
const CHANGED = "lm-text-size-changed";
const LABELS: Record<TextSize, { label: string; means: string }> = {
  small: { label: "Small", means: "Smaller writing, more on the screen." },
  normal: { label: "Normal", means: "The usual size." },
  large: { label: "Large", means: "Bigger writing, easier to read." },
  largest: { label: "Largest", means: "The biggest writing." },
};

let unsaved: TextSize | null = null;

function chosen(): TextSize {
  if (unsaved) return unsaved;
  try {
    const saved = localStorage.getItem(TEXT_SIZE_KEY) as TextSize | null;
    return saved && TEXT_SIZES.includes(saved) ? saved : "normal";
  } catch {
    return "normal";
  }
}

function choose(size: TextSize) {
  try {
    localStorage.setItem(TEXT_SIZE_KEY, size);
    unsaved = null;
  } catch {
    unsaved = size;
  }
  if (size === "normal") delete document.documentElement.dataset.textSize;
  else document.documentElement.dataset.textSize = size;
  window.dispatchEvent(new Event(CHANGED));
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

/** Small, Normal, Large or Largest writing, kept on this device. The page content grows; the menus stay put. */
export function TextSizeChoice({ labelledBy }: { labelledBy: string }) {
  const size = useSyncExternalStore(subscribe, chosen, (): TextSize => "normal");
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-labelledby={labelledBy} className="segments">
        {TEXT_SIZES.map((value) => (
          <button key={value} type="button" aria-pressed={size === value} onClick={() => choose(value)} className="segment" data-size={value}>
            <span className="flex flex-col items-center gap-0.5 py-1">
              <span aria-hidden="true" className="text-size-sample">
                A
              </span>
              <span className="text-[12px] font-semibold">{LABELS[value].label}</span>
            </span>
          </button>
        ))}
      </div>
      <p aria-live="polite" className="look-body text-ink-2">
        <strong className="font-semibold text-ink">{LABELS[size].label}.</strong> {LABELS[size].means}
      </p>
    </div>
  );
}
