"use client";

import { useEffect, useRef } from "react";

type SheetProps = {
  /** Read out by screen readers when the sheet opens. */
  label: string;
  onClose: () => void;
  /** A small question in the middle of the screen instead of a sheet from the bottom. */
  middle?: boolean;
  children: React.ReactNode;
};

/**
 * A sheet from the bottom on phones, a centred panel on computers. Render it to
 * open it, stop rendering it to close it. The browser's own dialog keeps
 * keyboard focus inside, closes on Escape and gives focus back afterwards.
 */
export function Sheet({ label, onClose, middle = false, children }: SheetProps) {
  const dialog = useRef<HTMLDialogElement>(null);
  const opener = useRef<Element | null>(null);
  useEffect(() => {
    const element = dialog.current;
    if (element && !element.open) {
      opener.current = document.activeElement;
      element.showModal();
      // A question starts on its safe answer, so Enter never deletes by accident.
      element.querySelector<HTMLElement>("[data-safe]")?.focus();
    }
    // Choosing something takes the sheet away without closing it first, so give the keyboard its place back.
    return () => {
      if (document.activeElement === document.body && opener.current instanceof HTMLElement) opener.current.focus({ preventScroll: true });
    };
  }, []);

  return (
    <dialog
      ref={dialog}
      role={middle ? "alertdialog" : undefined}
      aria-label={label}
      onClose={onClose}
      onClick={(event) => {
        if (event.target === event.currentTarget) event.currentTarget.close();
      }}
      className={`sheet ${middle ? "sheet-middle" : ""}`}
    >
      <div className="sheet-panel">
        {!middle && <div aria-hidden="true" className="mx-auto mb-3.5 h-[5px] w-10 rounded-full bg-line-2 sm:hidden" />}
        {children}
      </div>
    </dialog>
  );
}
