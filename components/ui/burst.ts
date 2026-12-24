/**
 * A ring of small dots scattering from a button (CSS: .burst-dot), to confirm
 * a small win such as copying an invitation link. The dots live on <body> until
 * their animation ends. Nothing happens with reduced motion.
 */
export function burst(from: Element | null, count = 10) {
  if (!from || window.matchMedia("(prefers-reduced-motion: reduce)").matches) return;
  const box = from.getBoundingClientRect();
  const x = box.left + box.width / 2 - 3;
  const y = box.top + box.height / 2 - 3;
  for (let i = 0; i < count; i++) {
    const angle = (i / count) * Math.PI * 2;
    const distance = box.width / 2 + 10 + (i % 2) * 8;
    const dot = document.createElement("span");
    dot.className = "burst-dot";
    dot.setAttribute("aria-hidden", "true");
    dot.style.left = `${x}px`;
    dot.style.top = `${y}px`;
    dot.style.setProperty("--dx", `${Math.cos(angle) * distance}px`);
    dot.style.setProperty("--dy", `${Math.sin(angle) * Math.min(distance, 34)}px`);
    dot.addEventListener("animationend", () => dot.remove(), { once: true });
    document.body.appendChild(dot);
  }
}
