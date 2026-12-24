const PATHS = {
  star: "M12 2.8l2.7 5.6 6.1.8-4.5 4.2 1.1 6.1L12 16.6l-5.4 2.9 1.1-6.1-4.5-4.2 6.1-.8z",
  clients: "M16 19v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M9.5 10.5a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M21 19v-1a4 4 0 0 0-3-3.9M16 3.6a3.5 3.5 0 0 1 0 6.8",
  deals: "M4 7h16v12H4zM9 7V5h6v2M4 12h16",
  more: "M5 12h.01M12 12h.01M19 12h.01",
  plus: "M12 5v14M5 12h14",
  back: "m15 18-6-6 6-6",
  forward: "m9 6 6 6-6 6",
  down: "m6 9 6 6 6-6",
  whatsapp: "M21 12a9 9 0 0 1-13.5 7.8L3 21l1.2-4.5A9 9 0 1 1 21 12z",
  call: "M5 4h4l2 5-2.5 1.5a11 11 0 0 0 5 5L15 13l5 2v4a2 2 0 0 1-2 2A16 16 0 0 1 3 6a2 2 0 0 1 2-2",
  email: "M3 6h18v12H3zM3 7l9 6 9-6",
  import: "M12 4v11m0 0-4-4m4 4 4-4M5 20h14",
  search: "M18 11a7 7 0 1 1-14 0 7 7 0 0 1 14 0ZM20 20l-3.5-3.5",
  tick: "m5 12.5 4.5 4.5L19 7",
} as const;

export type IconName = keyof typeof PATHS;

/** Line icons in the text's own colour. The line is 2px thick at any size, like the bold text beside it. Decorative: give the button or link its own label. */
export function Icon({ name, className = "size-5", weight = 2 }: { name: IconName; className?: string; weight?: number }) {
  return (
    <svg viewBox="0 0 24 24" aria-hidden="true" data-icon={name} className={`shrink-0 fill-none stroke-current ${className}`} strokeWidth={weight} strokeLinecap="round" strokeLinejoin="round">
      <path d={PATHS[name]} vectorEffect="non-scaling-stroke" />
    </svg>
  );
}
