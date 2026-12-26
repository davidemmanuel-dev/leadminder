"use client";

import { useSyncExternalStore, useTransition } from "react";
import { ShopDrawing } from "@/components/follow-ups/shop-drawing";
import { Sheet } from "@/components/ui/sheet";
import { showToast } from "@/components/ui/toast";
import type { FormState } from "@/lib/auth/form-state";
import { Busy } from "@/components/ui/busy";

type Win = { title: string; amount: string | null; client: string; undo: () => Promise<FormState> };

// Kept outside React: the deal's card moves to "Won" and is drawn again, but this stays.
let current: Win | null = null;
const listeners = new Set<() => void>();
function set(win: Win | null) {
  current = win;
  listeners.forEach((listener) => listener());
}
function subscribe(listener: () => void) {
  listeners.add(listener);
  return () => listeners.delete(listener);
}

export const showWin = (win: Win) => set(win);

const COLOURS = ["bg-green-700", "bg-gold-500", "bg-clay-500", "bg-green-300"];
/** Bits of paper thrown up from the drawing, once. Hidden when the phone asks for less motion. */
function Confetti() {
  return (
    <div aria-hidden="true" className="pointer-events-none absolute top-24 left-1/2">
      {Array.from({ length: 24 }, (_, i) => {
        const angle = Math.PI * (1 + (i + 0.5) / 24);
        const reach = 90 + ((i * 37) % 60);
        const path = { "--x": `${Math.round(Math.cos(angle) * reach)}px`, "--y": `${Math.round(Math.sin(angle) * reach)}px`, "--turn": `${((i * 97) % 540) - 270}deg` };
        return <span key={i} className={`confetti ${COLOURS[i % COLOURS.length]}`} style={path as React.CSSProperties} />;
      })}
    </div>
  );
}

/** The moment a deal is won. Lives once in the signed-in frame. */
export function WonHost() {
  const win = useSyncExternalStore(subscribe, () => current, () => null);
  const [pending, startTransition] = useTransition();
  if (!win) return null;

  function undo(win: Win) {
    startTransition(async () => {
      const result = await win.undo();
      set(null);
      showToast(result.message ?? "Undone.");
    });
  }

  return (
    <Sheet label="You won it!" onClose={() => set(null)}>
      <div className="relative flex flex-col items-center text-center">
        <Confetti />
        <ShopDrawing moment="won" />
        <h2 className="look-headline mt-2">You won it!</h2>
        <p className="look-body num mt-1 max-w-[320px] text-ink-2 wrap-anywhere">
          {win.title}
          {win.amount && (
            <>
              , <strong className="font-extrabold text-ink">{win.amount}</strong>
            </>
          )}{" "}
          with {win.client}.
        </p>
        <button type="button" onClick={() => set(null)} className="pill pill-main pill-big mt-5 w-full">
          Great
        </button>
        <button type="button" onClick={() => undo(win)} disabled={pending} className="btn btn-text mt-1 min-h-12">
          <Busy pending={pending} label="Undoing…">{"Undo, it isn't won yet"}</Busy>
        </button>
      </div>
    </Sheet>
  );
}
