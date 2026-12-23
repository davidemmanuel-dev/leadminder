"use client";

import { useSyncExternalStore } from "react";
import { THEME_KEY } from "@/components/theme-script";

const CHANGED = "lm-theme-changed";

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

function choose(theme: "light" | "dark") {
  document.documentElement.dataset.theme = theme;
  try {
    localStorage.setItem(THEME_KEY, theme);
  } catch {
    // Private browsing can refuse storage; the choice then lasts until the page closes.
  }
  window.dispatchEvent(new Event(CHANGED));
}

/** Light or dark, remembered on this device. */
export function ThemePicker() {
  const theme = useSyncExternalStore(
    subscribe,
    () => (document.documentElement.dataset.theme === "dark" ? "dark" : "light"),
    () => "light",
  );
  return (
    <fieldset>
      <legend className="mb-2 font-medium">Appearance</legend>
      <div className="flex gap-2">
        {(["light", "dark"] as const).map((option) => (
          <button
            key={option}
            type="button"
            aria-pressed={theme === option}
            onClick={() => choose(option)}
            className="min-h-11 rounded-lg border border-line-strong px-4 font-medium hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent aria-pressed:border-accent aria-pressed:bg-accent-soft aria-pressed:text-accent"
          >
            {option === "light" ? "Light" : "Dark"}
          </button>
        ))}
      </div>
    </fieldset>
  );
}
