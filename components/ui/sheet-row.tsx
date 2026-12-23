import { Icon } from "@/components/ui/icon";

type SheetRowProps = {
  /** A dot or initials. */
  lead?: React.ReactNode;
  title: string;
  note?: string | null;
  chosen?: boolean;
  disabled?: boolean;
  onClick: () => void;
};

/** One choice in a sheet: a large row, with a tick on the current one. */
export function SheetRow({ lead, title, note, chosen = false, disabled, onClick }: SheetRowProps) {
  return (
    <button
      type="button"
      aria-pressed={chosen}
      disabled={disabled}
      onClick={onClick}
      className="press flex min-h-14 w-full items-center gap-3 rounded-xl px-3 py-1.5 text-left whitespace-normal hover:bg-soft disabled:opacity-60 aria-pressed:bg-green-100"
    >
      {lead}
      <span className="min-w-0 flex-1">
        <span className="look-name block">{title}</span>
        {note && <span className="look-body num block text-ink-2 wrap-anywhere">{note}</span>}
      </span>
      {chosen && <Icon name="tick" className="size-5 animate-tick text-green-900" weight={2.6} />}
    </button>
  );
}
