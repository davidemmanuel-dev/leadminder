type FilterChipsProps<Key extends string> = {
  /** Read out by screen readers, such as "Show". */
  label: string;
  chips: { key: Key; label: string; count: number | string }[];
  chosen: Key;
  onChoose: (key: Key) => void;
};

export function FilterChips<Key extends string>({ label, chips, chosen, onChoose }: FilterChipsProps<Key>) {
  return (
    <div role="group" aria-label={label} className="chip-row chip-row-wrap">
      {chips.map((chip) => (
        <button key={chip.key} type="button" aria-pressed={chip.key === chosen} onClick={() => onChoose(chip.key)} className="look-chip num">
          {chip.label} {chip.count}
        </button>
      ))}
    </div>
  );
}
