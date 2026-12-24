"use client";

import { useEffect, useSyncExternalStore } from "react";
import { DARK_QUERY, THEME_KEY } from "@/components/theme-script";
import { Icon } from "@/components/ui/icon";

const CHANGED = "lm-theme-changed";
const CHOICES = [
  { value: "light", label: "Light", means: "Always light." },
  { value: "dark", label: "Dark", means: "Always dark. Easier on the eyes at night." },
  { value: "auto", label: "Phone", means: "Light or dark, whichever your phone is using." },
] as const;
type Theme = (typeof CHOICES)[number]["value"];

// Private browsing can refuse storage; the choice then lasts until the page closes.
let unsaved: Theme | null = null;

function chosen(): Theme {
  if (unsaved) return unsaved;
  try {
    const saved = localStorage.getItem(THEME_KEY);
    return saved === "dark" || saved === "auto" ? saved : "light";
  } catch {
    return "light";
  }
}

function apply() {
  const theme = chosen();
  const dark = theme === "dark" || (theme === "auto" && window.matchMedia(DARK_QUERY).matches);
  if (dark) document.documentElement.dataset.theme = "dark";
  else delete document.documentElement.dataset.theme;
}

function subscribe(onChange: () => void) {
  window.addEventListener(CHANGED, onChange);
  return () => window.removeEventListener(CHANGED, onChange);
}

function choose(theme: Theme) {
  try {
    localStorage.setItem(THEME_KEY, theme);
    unsaved = null;
  } catch {
    unsaved = theme;
  }
  apply();
  window.dispatchEvent(new Event(CHANGED));
}

/** Keeps "Phone" in step when the phone itself switches between light and dark. */
export function ThemeFollower() {
  useEffect(() => {
    apply(); // The page shown after a crash starts without the choice.
    const query = window.matchMedia(DARK_QUERY);
    query.addEventListener("change", apply);
    return () => query.removeEventListener("change", apply);
  }, []);
  return null;
}

/** Light, dark, or whatever the phone uses, remembered on this device. */
export function ThemePicker() {
  return (
    <section aria-labelledby="appearance-heading" className="flex flex-col gap-2 pt-6">
      <h2 id="appearance-heading" className="look-heading text-ink-2">
        Light or dark
      </h2>
      <ThemeChoice labelledBy="appearance-heading" />
    </section>
  );
}

/** Light, Dark or Phone, with a line saying what the choice means. Name it with a heading's id. */
export function ThemeChoice({ labelledBy }: { labelledBy: string }) {
  const theme = useSyncExternalStore(subscribe, chosen, () => "light");
  return (
    <div className="flex flex-col gap-2">
      <div role="group" aria-labelledby={labelledBy} className="segments">
        {CHOICES.map(({ value, label }) => (
          <button key={value} type="button" aria-pressed={theme === value} onClick={() => choose(value)} className="segment">
            {label}
          </button>
        ))}
      </div>
      <p aria-live="polite" className="look-body text-ink-2">
        {CHOICES.find(({ value }) => value === theme)?.means}
      </p>
    </div>
  );
}

const NEXT: Record<Theme, Theme> = { light: "dark", dark: "auto", auto: "light" };
const SWITCH_ICON = { light: "sun", dark: "moon", auto: "phone" } as const;

/** One button in the side bar: Light, then Dark, then Phone. The new icon arrives through a short blur. */
export function ThemeSwitch() {
  const theme = useSyncExternalStore(subscribe, chosen, (): Theme => "light");
  const now = CHOICES.find(({ value }) => value === theme)!;
  const next = CHOICES.find(({ value }) => value === NEXT[theme])!;
  const label = `${now.label} look. Switch to ${next.label.toLowerCase()}`;
  return (
    <button type="button" onClick={() => choose(next.value)} title={label} aria-label={label} className="desk-icon-button">
      <span key={theme} className="swap-in flex">
        <Icon name={SWITCH_ICON[theme]} className="size-[18px]" />
      </span>
    </button>
  );
}
