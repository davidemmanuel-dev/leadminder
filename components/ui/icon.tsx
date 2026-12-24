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
  team: "M17 20v-1a4 4 0 0 0-4-4H7a4 4 0 0 0-4 4v1M10 11a4 4 0 1 0 0-8 4 4 0 0 0 0 8M21 20v-1a4 4 0 0 0-3-3.9",
  profile: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 13a3.5 3.5 0 1 0 0-7 3.5 3.5 0 0 0 0 7M6.2 18.4a7 7 0 0 1 11.6 0",
  sun: "M12 16a4 4 0 1 0 0-8 4 4 0 0 0 0 8M12 2v2M12 20v2M4.9 4.9l1.4 1.4M17.7 17.7l1.4 1.4M2 12h2M20 12h2M4.9 19.1l1.4-1.4M17.7 6.3l1.4-1.4",
  moon: "M20 14.5A8 8 0 1 1 9.5 4a6.5 6.5 0 0 0 10.5 10.5z",
  phone: "M7 2h10v20H7zM11 18h2",
  logout: "M15 4h4v16h-4M10 17l5-5-5-5M15 12H3",
  pipeline: "M3 17l6-6 4 4 8-8M15 7h6v6",
  late: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M12 7v5l3 2",
  won: "M8 21h8M12 17v4M7 4h10v5a5 5 0 0 1-10 0zM17 6h3v1a3 3 0 0 1-3 3M7 6H4v1a3 3 0 0 0 3 3",
  lost: "M12 21a9 9 0 1 0 0-18 9 9 0 0 0 0 18M15 9l-6 6M9 9l6 6",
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
