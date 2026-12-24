/** A round avatar with someone's initials (LeadMinder stores no photos). */
export function Initials({ name, size = "md" }: { name: string; size?: "md" | "lg" }) {
  const letters = name
    .split(/\s+/)
    .filter(Boolean)
    .slice(0, 2)
    .map((part) => part[0]?.toUpperCase())
    .join("");
  const box = size === "lg" ? "size-14 text-lg" : "size-9 text-xs";
  return (
    <span aria-hidden="true" className={`grid shrink-0 place-items-center rounded-full bg-slate-800 font-semibold text-slate-200 ${box}`}>
      {letters || "?"}
    </span>
  );
}
