"use client";

import { Monitor, Moon, Sun } from "lucide-react";
import { useEffect, useState } from "react";
import { THEME_KEY } from "@/lib/ui/theme";

export type ThemeChoice = "system" | "light" | "dark";

const NEXT: Record<ThemeChoice, ThemeChoice> = { system: "light", light: "dark", dark: "system" };
const LABEL: Record<ThemeChoice, string> = { system: "System theme", light: "Light theme", dark: "Dark theme" };
const ICON = { system: Monitor, light: Sun, dark: Moon };

/** Applies a choice to the page: adds or removes the `dark` class on <html>. */
function apply(choice: ThemeChoice) {
  const dark = choice === "dark" || (choice === "system" && window.matchMedia("(prefers-color-scheme: dark)").matches);
  document.documentElement.classList.toggle("dark", dark);
}

function readChoice(): ThemeChoice {
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "light" || saved === "dark" ? saved : "system";
  } catch {
    return "system";
  }
}

/**
 * Switches between System, Light and Dark. The choice is remembered in this
 * browser. Animation 6 (icon swap): the new icon arrives through a heavy blur.
 */
export function ThemeToggle() {
  // Start as "system" on the server and first render, then read the saved choice.
  const [choice, setChoice] = useState<ThemeChoice>("system");

  useEffect(() => {
    // Reading browser storage has to wait until after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setChoice(readChoice());
  }, []);

  useEffect(() => {
    if (choice !== "system") return;
    const media = window.matchMedia("(prefers-color-scheme: dark)");
    const follow = () => apply("system");
    media.addEventListener("change", follow);
    return () => media.removeEventListener("change", follow);
  }, [choice]);

  const next = NEXT[choice];
  const Icon = ICON[choice];

  return (
    <button
      type="button"
      onClick={() => {
        setChoice(next);
        apply(next);
        try {
          if (next === "system") localStorage.removeItem(THEME_KEY);
          else localStorage.setItem(THEME_KEY, next);
        } catch {
          // Private browsing: the choice just isn't remembered.
        }
      }}
      title={`${LABEL[choice]}. Switch to ${LABEL[next].toLowerCase()}`}
      aria-label={`${LABEL[choice]}. Switch to ${LABEL[next].toLowerCase()}`}
      className="inline-grid size-9 shrink-0 place-items-center rounded-lg border border-neutral-700 text-neutral-200 transition-colors hover:bg-neutral-800 focus-visible:outline-2 focus-visible:outline-violet-400"
    >
      <span key={choice} className="lm-swap-heavy">
        <Icon aria-hidden="true" className="size-4" />
      </span>
    </button>
  );
}

