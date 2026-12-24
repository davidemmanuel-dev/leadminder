"use client";

import Link from "next/link";
import { unstable_rethrow, usePathname, useRouter } from "next/navigation";
import { useCallback, useEffect, useId, useLayoutEffect, useRef, useState } from "react";
import { finishTour } from "@/lib/tour/actions";
import { TOUR_STEPS } from "@/lib/tour/steps";

/** Set by "Show me around" in Settings, read once on Today. */
export const TOUR_AGAIN_KEY = "lm-tour-again";
/** Turns off the tour that shows by itself (the browser tests set it). */
const TOUR_OFF_KEY = "lm-tour-off";
const doneKey = (userId: string) => `lm-toured:${userId}`;

type Box = { top: number; left: number; width: number; height: number };

/**
 * The first one of these that is on screen: phones, tablets and computers each have their own menu.
 * A plain name means `data-tour="name"`; anything starting with a CSS character is a selector.
 */
function findTarget(name: string): HTMLElement | null {
  const selector = /^[.#[]/.test(name) || name.includes("[") ? name : `[data-tour="${CSS.escape(name)}"]`;
  for (const element of document.querySelectorAll<HTMLElement>(selector)) {
    const box = element.getBoundingClientRect();
    if (box.width > 0 && box.height > 0 && getComputedStyle(element).visibility !== "hidden") return element;
  }
  return null;
}

function boxOf(element: HTMLElement): Box {
  const { top, left, width, height } = element.getBoundingClientRect();
  return { top, left, width, height };
}

/**
 * The first-time tour: a few cards that point at each part of the app and say
 * what it does. It shows once on Today after someone starts or joins a
 * business, and again whenever they ask from Settings.
 */
export function Tour({ userId, toured }: { userId: string; toured: boolean }) {
  const pathname = usePathname();
  const router = useRouter();
  const [step, setStep] = useState<number | null>(null);
  const page = step === null ? null : (TOUR_STEPS[step].page ?? null);

  // While the tour is open, things that hide themselves (the + while scrolling) stay put.
  useEffect(() => {
    if (step === null) return;
    document.documentElement.dataset.touring = "";
    return () => {
      delete document.documentElement.dataset.touring;
    };
  }, [step]);

  // The tour walks around the app: each step opens its page first.
  useEffect(() => {
    if (page && page !== pathname) router.push(page);
  }, [page, pathname, router]);

  useEffect(() => {
    if (pathname !== "/today" || step !== null) return;
    const again = sessionStorage.getItem(TOUR_AGAIN_KEY) === "1";
    const off = toured || localStorage.getItem(doneKey(userId)) === "1" || localStorage.getItem(TOUR_OFF_KEY) === "1";
    if (!again && off) return;
    sessionStorage.removeItem(TOUR_AGAIN_KEY);
    // Let Today draw first, so the things it points at are there.
    const timer = setTimeout(() => setStep(0), 600);
    return () => clearTimeout(timer);
  }, [pathname, step, toured, userId]);

  const close = useCallback(() => {
    setStep(null);
    localStorage.setItem(doneKey(userId), "1");
    if (!toured) {
      finishTour().catch((error: unknown) => {
        unstable_rethrow(error);
        // Not saved on the account; this browser still remembers.
      });
    }
  }, [toured, userId]);

  if (step === null) return null;
  // Until its page has opened, nothing is shown: the card would point at the page being left.
  if (page && page !== pathname) return <div className="tour" aria-hidden="true"><div className="tour-shield" data-dim="" /></div>;
  return <TourCard key={step} index={step} onMove={setStep} onClose={close} />;
}

function TourCard({ index, onMove, onClose }: { index: number; onMove: (index: number) => void; onClose: () => void }) {
  const { target, title, body } = TOUR_STEPS[index];
  const last = index === TOUR_STEPS.length - 1;
  const [box, setBox] = useState<Box | null>(null);
  const card = useRef<HTMLDivElement>(null);
  const titleId = useId();
  const bodyId = useId();

  // Find what this step points at (it may still be loading), and follow it if the page moves.
  useLayoutEffect(() => {
    if (!target) return;
    let element: HTMLElement | null = null;
    let tries = 0;
    let frame = 0;
    const measure = () => element && setBox(boxOf(element));
    const look = () => {
      element = findTarget(target);
      if (element) {
        element.scrollIntoView({ block: "center" });
        measure();
      } else if (tries++ < 240) frame = requestAnimationFrame(look);
    };
    look();
    window.addEventListener("resize", measure);
    window.addEventListener("scroll", measure, true);
    return () => {
      cancelAnimationFrame(frame);
      window.removeEventListener("resize", measure);
      window.removeEventListener("scroll", measure, true);
    };
  }, [target]);

  // The main button gets the focus, so Enter moves on and a screen reader reads the card.
  useEffect(() => {
    card.current?.querySelector<HTMLElement>("[data-main]")?.focus();
  }, []);

  function onKeyDown(event: React.KeyboardEvent) {
    if (event.key === "Escape") {
      event.preventDefault();
      onClose();
    } else if (event.key === "Tab" && card.current) {
      // Keep the keyboard inside the card while it is open.
      const stops = [...card.current.querySelectorAll<HTMLElement>("a[href], button:not([disabled])")];
      const first = stops[0];
      const end = stops[stops.length - 1];
      if (event.shiftKey && document.activeElement === first) {
        event.preventDefault();
        end.focus();
      } else if (!event.shiftKey && document.activeElement === end) {
        event.preventDefault();
        first.focus();
      }
    }
  }

  return (
    <div className="tour" onKeyDown={onKeyDown}>
      <div className="tour-shield" aria-hidden="true" data-dim={box ? undefined : ""} />
      {box && <div className="tour-spot" aria-hidden="true" style={{ top: box.top - 6, left: box.left - 6, width: box.width + 12, height: box.height + 12 }} />}
      <div ref={card} role="dialog" aria-modal="true" aria-labelledby={titleId} aria-describedby={bodyId} className="tour-card" style={placeCard(box)}>
        <p className="small num font-bold text-ink-2">
          {index + 1} of {TOUR_STEPS.length}
        </p>
        <h2 id={titleId} className="look-name pt-1 text-[19px]">
          {title}
        </h2>
        <p id={bodyId} className="look-body pt-1.5 text-ink-2">
          {body}
        </p>
        <div aria-hidden="true" className="tour-progress">
          <span style={{ width: `${((index + 1) / TOUR_STEPS.length) * 100}%` }} />
        </div>
        <div className="flex flex-wrap items-center gap-2 pt-4">
          {!last && (
            <button type="button" onClick={onClose} className="btn btn-plain mr-auto px-2">
              Skip tour
            </button>
          )}
          {index > 0 && !last && (
            <button type="button" onClick={() => onMove(index - 1)} className="pill">
              Back
            </button>
          )}
          {last ? (
            <>
              <button type="button" onClick={onClose} className="pill mr-auto">
                Close
              </button>
              <Link href="/contacts/new" onClick={onClose} data-main className="pill pill-main">
                Add my first client
              </Link>
            </>
          ) : (
            <button type="button" data-main onClick={() => onMove(index + 1)} className="pill pill-main">
              {index === 0 ? "Show me" : "Next"}
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

const GAP = 14;

/** Beside the side bar on computers, above the bottom menu on phones, otherwise under the thing it points at. */
function placeCard(box: Box | null): React.CSSProperties {
  if (!box || typeof window === "undefined") return {};
  const vw = window.innerWidth;
  const vh = window.innerHeight;
  const width = Math.min(340, vw - 24);
  const room = 300; // About as tall as a card.
  const clampLeft = (left: number) => Math.max(12, Math.min(left, vw - width - 12));
  const clampTop = (top: number) => Math.max(12, Math.min(top, vh - room));
  if (box.left + box.width < 300 && vw >= 1024) {
    return { width, left: box.left + box.width + GAP + 6, top: clampTop(box.top - 12), transform: "none" };
  }
  const left = clampLeft(box.left + box.width / 2 - width / 2);
  const bottomEdge = box.top + box.height;
  const onScreen = box.top >= 0 && bottomEdge <= vh;
  if (onScreen && vh - bottomEdge >= room) return { width, left, top: bottomEdge + GAP + 6, transform: "none" };
  if (onScreen && box.top >= room) return { width, left, top: "auto", bottom: vh - box.top + GAP + 6, transform: "none" };
  // The thing is taller than the screen: the card sits at the bottom, over it, always in view.
  return { width, left: clampLeft((vw - width) / 2), top: "auto", bottom: Math.max(16, vw < 640 ? 96 : 24), transform: "none" };
}
