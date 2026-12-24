"use client";

import { useRef, type ReactNode } from "react";

/**
 * Animation 1, 3D tilt: the card leans toward the pointer with a soft glare
 * under it. Only with a mouse or trackpad (not touch), and never when the
 * device asks for reduced motion.
 */
export function TiltCard({ children, className = "" }: { children: ReactNode; className?: string }) {
  const ref = useRef<HTMLDivElement>(null);

  function reset() {
    const el = ref.current;
    if (!el) return;
    el.style.setProperty("--rx", "0deg");
    el.style.setProperty("--ry", "0deg");
    el.style.setProperty("--glare", "0");
  }

  return (
    <div
      ref={ref}
      className={`lm-tilt relative ${className}`}
      onPointerMove={(event) => {
        const el = ref.current;
        if (!el || event.pointerType === "touch" || matchMedia("(prefers-reduced-motion: reduce)").matches) return;
        const box = el.getBoundingClientRect();
        const x = (event.clientX - box.left) / box.width;
        const y = (event.clientY - box.top) / box.height;
        el.style.setProperty("--ry", `${(x - 0.5) * 10}deg`);
        el.style.setProperty("--rx", `${(0.5 - y) * 8}deg`);
        el.style.setProperty("--gx", `${x * 100}%`);
        el.style.setProperty("--gy", `${y * 100}%`);
        el.style.setProperty("--glare", "1");
      }}
      onPointerLeave={reset}
    >
      {children}
      <span aria-hidden="true" className="lm-tilt-glare" />
    </div>
  );
}
