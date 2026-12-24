"use client";

import { usePathname } from "next/navigation";
import { createContext, useContext, useEffect, useEffectEvent, useRef } from "react";
import { showToast } from "@/components/ui/toast";

/**
 * Keeps what someone is typing, in case they turn out to be signed out.
 *
 * One draft at a time, in this browser tab only (sessionStorage). It is put back
 * only after the sign-in page has sent the same person back to the same page, and
 * it is forgotten when they leave the page, sign out or someone else signs in.
 * Passwords, files and hidden fields are never kept.
 */
type Draft = { owner: string; path: string; form: string; values: Record<string, string>; back?: boolean };

const KEY = "lm_draft";

function read(): Draft | null {
  try {
    return JSON.parse(sessionStorage.getItem(KEY) ?? "null");
  } catch {
    return null;
  }
}

function write(draft: Draft) {
  try {
    sessionStorage.setItem(KEY, JSON.stringify(draft));
  } catch {
    // Storage is full or switched off: the form still works, only without this safety net.
  }
}

export function forgetDraft() {
  try {
    sessionStorage.removeItem(KEY);
  } catch {
    // Nothing was kept.
  }
}

/** The sign-in page calls this with the page it will open next. */
export function keepDraftFor(next: string) {
  const draft = read();
  if (!draft) return;
  if (next.split("?")[0] === draft.path) write({ ...draft, back: true });
  else forgetDraft();
}

const Owner = createContext<string | null>(null);

/** Wraps the signed-in pages, so a draft always belongs to one person and one page. */
export function DraftOwner({ id, children }: { id: string; children: React.ReactNode }) {
  const path = usePathname();
  useEffect(() => {
    const draft = read();
    if (draft && path !== "/login" && (draft.owner !== id || draft.path !== path)) forgetDraft();
  }, [id, path]);
  return <Owner value={id}>{children}</Owner>;
}

type Control = HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement;

function controls(form: HTMLFormElement) {
  return [...form.elements].filter(
    (element): element is Control =>
      (element instanceof HTMLInputElement && !["password", "file", "hidden", "submit", "button"].includes(element.type)) ||
      element instanceof HTMLTextAreaElement ||
      element instanceof HTMLSelectElement,
  );
}

const isChoice = (control: Control): control is HTMLInputElement => control instanceof HTMLInputElement && (control.type === "radio" || control.type === "checkbox");

/** Whether someone has already changed it since the page arrived. */
const changed = (control: Control) =>
  isChoice(control) ? control.checked !== control.defaultChecked : !(control instanceof HTMLSelectElement) && control.value !== control.defaultValue;

function valuesOf(form: HTMLFormElement) {
  const values: Record<string, string> = {};
  for (const control of controls(form)) {
    if (control.name && (!isChoice(control) || control.checked)) values[control.name] = control.value;
  }
  return values;
}

function putBack(form: HTMLFormElement, values: Record<string, string>) {
  for (const control of controls(form)) {
    const value = values[control.name];
    if (value === undefined) continue;
    if (isChoice(control)) {
      if (control.value === value && !control.checked) control.click();
      continue;
    }
    if (control.value === value) continue;
    // The browser's own setter, so React notices the change in fields it controls.
    Object.getOwnPropertyDescriptor(Object.getPrototypeOf(control), "value")?.set?.call(control, value);
    control.dispatchEvent(new Event(control instanceof HTMLSelectElement ? "change" : "input", { bubbles: true }));
    const folded = control.closest("details");
    if (folded) folded.open = true;
  }
}

/**
 * Give the returned ref to a form to keep its typing. `form` tells apart the
 * forms on one page. For a form that stays on
 * screen after saving, pass its result as `saved`, so each save forgets the draft.
 */
export function useDraft(form: string, saved?: unknown) {
  const owner = useContext(Owner);
  const path = usePathname();
  const ref = useRef<HTMLFormElement>(null);

  useEffect(() => {
    const element = ref.current;
    if (!element || !owner) return;
    const remember = () => write({ owner, path, form, values: valuesOf(element) });
    const draft = read();
    if (draft?.back && draft.owner === owner && draft.path === path && draft.form === form) {
      putBack(element, draft.values);
      // Once more for fields that only show after another answer, like "Why was it lost?".
      requestAnimationFrame(() => {
        putBack(element, draft.values);
        remember();
      });
      showToast("You're signed in again. We kept what you typed.");
    } else if (controls(element).some(changed)) {
      remember(); // Typed while the page was still loading.
    }
    element.addEventListener("input", remember);
    return () => element.removeEventListener("input", remember);
  }, [owner, path, form]);

  useEffect(() => {
    if (saved) forgetDraft();
  }, [saved]);

  return ref;
}

/** For forms in a sheet: opens the sheet again when typing was kept for it. */
export function useReopen(prefix: string, open: (rest: string) => void) {
  const owner = useContext(Owner);
  const path = usePathname();
  const reopen = useEffectEvent(open);
  useEffect(() => {
    const draft = read();
    if (draft?.back && draft.owner === owner && draft.path === path && draft.form.startsWith(prefix)) reopen(draft.form.slice(prefix.length));
  }, [owner, path, prefix]);
}
