"use client";

import { X } from "lucide-react";
import { useEffect, useState } from "react";
import { createPortal } from "react-dom";
import { SuccessCheck } from "./success-check";

/**
 * Animation 17, toast: a short message that slides in gently at the bottom of
 * the screen and leaves faster than it arrived, after a few seconds or when
 * closed. Screen readers announce it politely. Success toasts carry the
 * animated tick (animation 7).
 */
export function Toast({ message, tone = "success", duration = 4500 }: { message: string; tone?: "success" | "info"; duration?: number }) {
  const [phase, setPhase] = useState<"in" | "out" | "gone">("in");

  useEffect(() => {
    const leave = window.setTimeout(() => setPhase("out"), duration);
    return () => window.clearTimeout(leave);
  }, [duration]);

  // Toasts are attached to <body>, so no animated parent can move them.
  const [body, setBody] = useState<HTMLElement | null>(null);
  useEffect(() => {
    // The page body only exists in the browser, after the first render.
    // eslint-disable-next-line react-hooks/set-state-in-effect
    setBody(document.body);
  }, []);

  if (phase === "gone" || !body) return null;
  return createPortal(
    <div className="pointer-events-none fixed inset-x-0 bottom-4 z-50 flex justify-center px-4 lg:left-64">
      <div
        role="status"
        onAnimationEnd={() => phase === "out" && setPhase("gone")}
        className={`pointer-events-auto flex max-w-md items-center gap-3 rounded-full border border-line bg-surface py-2 pr-2 pl-3 text-sm font-medium text-ink shadow-lg shadow-black/10 ${
          phase === "in" ? "lm-toast-in" : "lm-toast-out"
        }`}
      >
        {tone === "success" ? <SuccessCheck /> : <span aria-hidden="true" className="size-2 rounded-full bg-accent" />}
        <span>{message}</span>
        <button
          type="button"
          onClick={() => setPhase("out")}
          aria-label="Dismiss message"
          className="grid size-7 place-items-center rounded-full text-faint hover:bg-sunken hover:text-ink focus-visible:outline-2 focus-visible:outline-accent"
        >
          <X aria-hidden="true" className="size-4" />
        </button>
      </div>
    </div>,
    body,
  );
}

const TOAST_EVENT = "lm-toast";

/** Shows a toast from anywhere in the app (needs <ToastHost /> in the page frame). */
export function showToast(message: string) {
  window.dispatchEvent(new CustomEvent(TOAST_EVENT, { detail: message }));
}

/**
 * Lives in the signed-in layout and shows toasts sent with showToast(). Kept
 * outside the board's cards so a message survives a card moving column.
 */
export function ToastHost() {
  const [toast, setToast] = useState<{ id: number; message: string } | null>(null);

  useEffect(() => {
    const onToast = (event: Event) => {
      const message = (event as CustomEvent<string>).detail;
      setToast((current) => ({ id: (current?.id ?? 0) + 1, message }));
    };
    window.addEventListener(TOAST_EVENT, onToast);
    return () => window.removeEventListener(TOAST_EVENT, onToast);
  }, []);

  return toast ? <Toast key={toast.id} message={toast.message} /> : null;
}
