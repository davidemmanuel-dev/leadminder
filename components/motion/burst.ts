/**
 * Animations 4 (confetti burst) and 18 (scattered particles). Pieces are
 * plain <span>s added to the page for about a second, then removed. Nothing
 * happens when the device asks for reduced motion.
 */
const CONFETTI_COLOURS = ["#7c3aed", "#a78bfa", "#10b981", "#f59e0b", "#0ea5e9", "#f43f5e"];

function reducedMotion() {
  return typeof window === "undefined" || matchMedia("(prefers-reduced-motion: reduce)").matches;
}

function spawn(className: string, x: number, y: number, vars: Record<string, string>, background: string, lifeMs: number) {
  const piece = document.createElement("span");
  piece.className = className;
  piece.setAttribute("aria-hidden", "true");
  piece.style.left = `${x}px`;
  piece.style.top = `${y}px`;
  piece.style.background = background;
  for (const [name, value] of Object.entries(vars)) piece.style.setProperty(name, value);
  document.body.appendChild(piece);
  window.setTimeout(() => piece.remove(), lifeMs);
}

/** Confetti flying up and out of an element, then falling: for winning a deal. */
export function burstConfetti(from: Element | null, count = 36) {
  if (!from || reducedMotion()) return;
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  for (let i = 0; i < count; i++) {
    const angle = Math.random() * Math.PI - Math.PI; // upwards half-circle
    const distance = 60 + Math.random() * 110;
    spawn(
      "lm-confetti",
      x,
      y,
      {
        "--dx": `${Math.cos(angle) * distance}px`,
        "--dy": `${Math.sin(angle) * distance}px`,
        "--r": `${Math.random() * 720 - 360}deg`,
      },
      CONFETTI_COLOURS[i % CONFETTI_COLOURS.length],
      1200,
    );
  }
}

/** A small ring of dots scattering from an element: a quick "done" flourish. */
export function burstParticles(from: Element | null, colour = "#7c3aed", count = 12) {
  if (!from || reducedMotion()) return;
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2;
  const y = box.top + box.height / 2;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2 + Math.random() * 0.4;
    const distance = 24 + Math.random() * 22;
    spawn("lm-particle", x - 3, y - 3, { "--dx": `${Math.cos(angle) * distance}px`, "--dy": `${Math.sin(angle) * distance}px` }, colour, 700);
  }
}
