const WIDTHS = [
  ["58%", "82%"],
  ["44%", "70%"],
  ["64%", "76%"],
  ["50%", "62%"],
];

/** Softly pulsing rows while a list loads. */
export function ListSkeleton({ label = "Loading your list" }: { label?: string }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-[18px] pt-2">
      {WIDTHS.map(([name, detail]) => (
        <div key={name} className="flex animate-soft-pulse gap-3.5">
          <span className="size-[22px] rounded-[7px] bg-soft" />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-3.5 rounded-full bg-soft" style={{ width: name }} />
            <span className="h-3 rounded-full bg-soft" style={{ width: detail }} />
          </span>
        </div>
      ))}
    </div>
  );
}
