/** Up to two initials from a name, e.g. "Ada Obi" → "AO". */
export function initialsOf(name: string) {
  return (
    name
      .split(/\s+/)
      .filter(Boolean)
      .slice(0, 2)
      .map((part) => part[0]?.toUpperCase())
      .join("") || "?"
  );
}

/** A round avatar with someone's initials (LeadMinder stores no photos). */
export function Initials({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const box = size === "lg" ? "size-14 text-lg" : "size-9 text-xs";
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-sunken font-semibold text-ink-soft ${box}`}>
      {initialsOf(name)}
    </span>
  );
}
