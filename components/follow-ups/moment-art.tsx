"use client";

import { useState } from "react";

/** The special moments, each with its own scene: first client, deal won, import finished, day cleared. */
export type Moment = "first" | "won" | "imported" | "cleared";

/** Three lines of a little client list: initials circle, name line, shorter line. */
function Row({ n, tick, short = false }: { n: number; tick?: boolean; short?: boolean }) {
  return (
    <span className="ma-row" style={{ "--n": n } as React.CSSProperties}>
      <span className="ma-dot" />
      <span className="ma-lines">
        <span className={`ma-line ${short ? "w-[55%]" : "w-[78%]"}`} />
        <span className="ma-line ma-line-soft w-[45%]" />
      </span>
      {tick && (
        <span className="ma-tick">
          <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="3.5" strokeLinecap="round" strokeLinejoin="round">
            <path d="M5 12.5l4.5 4.5L19 7.5" />
          </svg>
        </span>
      )}
    </span>
  );
}

const Bell = () => (
  <span className="ma-bell">
    <svg viewBox="0 0 24 24" fill="none" stroke="currentColor" strokeWidth="2.2" strokeLinecap="round" strokeLinejoin="round">
      <path d="M6 8a6 6 0 0 1 12 0c0 7 3 9 3 9H3s3-2 3-9" />
      <path d="M10.3 21a1.94 1.94 0 0 0 3.4 0" />
    </svg>
  </span>
);

function Scene({ moment }: { moment?: Moment }) {
  switch (moment) {
    case "first":
      return (
        <>
          <span className="ma-card ma-pop">
            <Row n={0} short />
            <span className="ma-bubble">
              <span className="ma-typing">
                <span />
                <span />
                <span />
              </span>
            </span>
          </span>
          <Bell />
        </>
      );
    case "imported":
      return (
        <span className="ma-card ma-list">
          {[0, 1, 2, 3].map((n) => (
            <Row key={n} n={n} short={n % 2 === 1} />
          ))}
        </span>
      );
    case "won":
      return (
        <>
          <span className="ma-confetti">
            {Array.from({ length: 12 }, (_, i) => (
              <span key={i} style={{ "--i": i } as React.CSSProperties} />
            ))}
          </span>
          <span className="ma-card ma-pop">
            <Row n={0} short />
            <span className="ma-stamp">Won</span>
          </span>
        </>
      );
    case "cleared":
      return (
        <>
          <span className="ma-sun" />
          <span className="ma-card ma-list">
            {[0, 1, 2].map((n) => (
              <Row key={n} n={n} tick short={n === 1} />
            ))}
          </span>
        </>
      );
    default:
      return (
        <>
          <span className="ma-card ma-list">
            {[0, 1, 2].map((n) => (
              <Row key={n} n={n} short={n === 1} />
            ))}
          </span>
          <Bell />
          <span className="ma-plus">+</span>
        </>
      );
  }
}

/**
 * A small animated scene in LeadMinder's black and white, for empty screens and happy moments. It
 * plays once, then loops gently; tapping or pointing at it plays it again. With reduced motion it
 * stays still. Decorative: the heading beside it says it all.
 */
export function MomentArt({ moment }: { moment?: Moment }) {
  const [play, setPlay] = useState(0);
  const again = () => setPlay((n) => n + 1);
  return (
    <span aria-hidden="true" className="moment-art" data-moment={moment ?? "empty"} onPointerEnter={again} onClick={again}>
      <span key={play} className="ma-stage">
        <Scene moment={moment} />
      </span>
    </span>
  );
}
