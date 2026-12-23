"use client";

import { usePathname } from "next/navigation";
import { useEffect, useSyncExternalStore, useTransition } from "react";
import type { FormState } from "@/lib/auth/form-state";
import { undoCompleteFollowUp } from "@/lib/follow-ups/actions";

type Toast = { text: string; undo?: () => Promise<FormState> };

// One message at a time, kept outside React so any component can show one.
let current: Toast | null = null;
const listeners = new Set<() => void>();
function set(toast: Toast | null) {
  current = toast;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

/** Shows a short message above the bottom menu. */
export function showToast(text: string, undo?: Toast["undo"]) {
  set({ text, undo });
}

/** Lives once in the signed-in layout. */
export function ToastHost() {
  const toast = useSyncExternalStore(subscribe, () => current, () => null);
  const pathname = usePathname();
  const [pending, startTransition] = useTransition();
  // A client's page can have a button above the menu; don't cover it.
  const raised = /^\/contacts\/[0-9a-f-]{36}$/.test(pathname);

  useEffect(() => {
    if (!toast || pending) return;
    // Longer when there is something to decide.
    const timer = setTimeout(() => set(null), toast.undo ? 8000 : 4500);
    return () => clearTimeout(timer);
  }, [toast, pending]);

  function undo() {
    startTransition(async () => {
      const result = await toast?.undo?.();
      set(result?.status === "error" ? { text: result.message ?? "Something went wrong. Please try again." } : { text: "Undone." });
    });
  }

  return (
    <div
      role="status"
      className={`pointer-events-none fixed inset-x-3.5 z-30 mx-auto max-w-[532px] ${raised ? "bottom-[166px]" : "bottom-[92px]"} sm:bottom-7`}
    >
      {toast && (
        <div
          key={toast.text}
          data-toast
          className="pointer-events-auto flex min-h-12 animate-toast items-center gap-2 rounded-[14px] bg-toast py-1 pr-1.5 pl-4 text-on-toast shadow-ink"
        >
          <p className="num flex-1 py-2 text-sm leading-snug">{toast.text}</p>
          {toast.undo && (
            <button type="button" onClick={undo} disabled={pending} className="min-h-11 px-3 text-[15px] font-extrabold text-toast-link">
              {pending ? "Undoing…" : "Undo"}
            </button>
          )}
        </div>
      )}
    </div>
  );
}

type ArrivalToastProps = {
  /** The address parameters that led here, such as "saved". Removed once shown, so going back doesn't repeat it. */
  params: string[];
  text: string;
  /** Set after finishing a follow-up, so it can be put back. */
  undoFollowUp?: { id: string; nextId: string | null };
};

/** Says what just happened on the page before this one. */
export function ArrivalToast({ params, text, undoFollowUp }: ArrivalToastProps) {
  const id = undoFollowUp?.id;
  const nextId = undoFollowUp?.nextId ?? null;
  const names = params.join(" ");
  useEffect(() => {
    const url = new URL(window.location.href);
    const found = names.split(" ").filter((name) => url.searchParams.has(name));
    if (found.length === 0) return;
    showToast(text, id ? () => undoCompleteFollowUp(id, nextId) : undefined);
    found.forEach((name) => url.searchParams.delete(name));
    window.history.replaceState(null, "", url.pathname + url.search);
  }, [names, text, id, nextId]);
  return null;
}
