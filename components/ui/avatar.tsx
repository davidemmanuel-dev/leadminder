import { initials } from "@/lib/format/name";

const TINTS = [
  "bg-accent-50 text-accent-700",
  "bg-warn-50 text-warn-600",
  "bg-purple-50 text-purple-700",
  "bg-gold-50 text-gold-700",
  "bg-line text-ink-2",
];

/** A client's initials. The colour comes from their id, so it never changes. */
export function Avatar({ id, name, large = false }: { id: string; name: string; large?: boolean }) {
  const tint = TINTS[Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % TINTS.length];
  return (
    <span aria-hidden="true" className={`flex shrink-0 items-center justify-center rounded-full font-extrabold ${large ? "size-14 text-xl" : "size-10 text-[15px]"} ${tint}`}>
      {initials(name)}
    </span>
  );
}
