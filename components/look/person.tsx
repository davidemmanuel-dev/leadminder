import { initials } from "@/lib/format/name";

export const WHEN_COLOURS = { late: "text-clay-700", today: "text-green-900", soon: "text-ink-2" };

const LABELS = {
  lead: { text: "New lead", dot: "bg-gold-500" },
  customer: { text: "Customer", dot: "bg-green-500" },
  inactive: { text: "Inactive", dot: "bg-ink-3" },
  waiting: { text: "Waiting on payment", dot: "bg-clay-500" },
  paid: { text: "Paid", dot: "bg-green-500" },
};

const TINTS = ["clay", "green", "plum", "gold"] as const;
const TINT_CLASSES = {
  clay: "bg-tint-clay text-on-tint-clay",
  green: "bg-tint-green text-on-tint-green",
  plum: "bg-tint-plum text-on-tint-plum",
  gold: "bg-tint-gold text-on-tint-gold",
};
const SIZES = { small: "size-8 text-[12px]", normal: "size-[50px] text-[17px]", large: "size-16 text-[22px]" };

/** The colour of someone's initials. It comes from their id, so it never changes. */
export function tintOf(id: string) {
  return TINTS[Array.from(id).reduce((sum, char) => sum + char.charCodeAt(0), 0) % TINTS.length];
}

/** Someone's initials. */
export function PersonAvatar({ id, name, size = "normal" }: { id: string; name: string; size?: keyof typeof SIZES }) {
  return (
    <span aria-hidden="true" data-avatar={size} className={`flex shrink-0 items-center justify-center rounded-full font-black ${SIZES[size]} ${TINT_CLASSES[tintOf(id)]}`}>
      {initials(name)}
    </span>
  );
}

/** A label as a small pill: a coloured dot, always with its words. */
export function PersonLabel({ label, note }: { label: keyof typeof LABELS; note?: string | null }) {
  return (
    <span className="flex flex-wrap items-center gap-x-2 gap-y-1 pt-0.5">
      <span className="label">
        <span aria-hidden="true" className={`size-[9px] shrink-0 rounded-full ${LABELS[label].dot}`} />
        {LABELS[label].text}
      </span>
      {note && <span className="small min-w-0 font-semibold text-ink-2 wrap-anywhere">{note}</span>}
    </span>
  );
}

export type PersonSummaryProps = {
  id: string;
  name: string;
  /** What to do next. */
  what: string;
  when: string;
  due: keyof typeof WHEN_COLOURS;
  label: keyof typeof LABELS;
  /** Said after the label, such as "for Bola". */
  note?: string | null;
  /** Shows all of `what`, however long. */
  full?: boolean;
};

export const ROW = "flex w-full items-center gap-3 px-4 py-2.5 text-left whitespace-normal -outline-offset-2 hover:bg-green-50 sm:rounded-card sm:px-6";

/** The three lines of a person in a list. Goes inside a button or link with the ROW classes. */
export function PersonSummary({ id, name, what, when, due, label, note, full = false }: PersonSummaryProps) {
  return (
    <>
      <PersonAvatar id={id} name={name} />
      <span className="flex min-w-0 flex-1 flex-col gap-0.5">
        <span className="flex items-baseline justify-between gap-2">
          <span className="look-name min-w-0">{name}</span>
          <span className={`num shrink-0 text-[13px] leading-[1.45] font-extrabold ${WHEN_COLOURS[due]}`}>{when}</span>
        </span>
        <span className={`look-body num text-ink-2 wrap-anywhere ${full ? "" : "line-clamp-2"}`}>{what}</span>
        <PersonLabel label={label} note={note} />
      </span>
    </>
  );
}
