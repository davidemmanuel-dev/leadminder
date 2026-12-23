import { tintOf } from "@/components/look/person";
import { initials } from "@/lib/format/name";

/** One choice. It can have a coloured dot, or someone's initials, in front. */
export type Option = { value: string; label: string; dot?: string; person?: { id: string; name: string } };

/** What an <option> needs to show its dot or initials (see select.field in globals.css). */
export function optionLook({ dot, person }: Option) {
  if (person) {
    const tint = tintOf(person.id);
    return { "data-initials": initials(person.name), style: { "--tint": `var(--tint-${tint})`, "--on-tint": `var(--on-tint-${tint})` } as React.CSSProperties };
  }
  return dot ? { "data-dot": "", style: { "--dot": dot } as React.CSSProperties } : {};
}

/** Teammates as choices, after "Nobody yet" or "Anyone". */
export const teammateOptions = (none: string, teammates: { id: string; name: string }[]): Option[] => [
  { value: "", label: none },
  ...teammates.map((t) => ({ value: t.id, label: t.name, person: t })),
];

export function Dot({ colour }: { colour: string }) {
  return <span aria-hidden="true" className="size-2.5 shrink-0 rounded-full" style={{ background: colour }} />;
}
