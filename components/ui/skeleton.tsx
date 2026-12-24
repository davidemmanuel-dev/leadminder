const WIDTHS = [
  ["58%", "82%"],
  ["44%", "70%"],
  ["64%", "76%"],
  ["50%", "62%"],
];

/** Softly pulsing rows while a list loads. */
export function ListSkeleton({ label = "Loading your list", avatars = false }: { label?: string; avatars?: boolean }) {
  return (
    <div role="status" aria-label={label} className="flex flex-col gap-[18px] pt-2">
      {WIDTHS.map(([name, detail]) => (
        <div key={name} className="flex animate-soft-pulse gap-3.5">
          <span className={`shrink-0 bg-soft ${avatars ? "size-[50px] rounded-full" : "size-[22px] rounded-[7px]"}`} />
          <span className="flex flex-1 flex-col gap-2">
            <span className="h-3.5 rounded-full bg-soft" style={{ width: name }} />
            <span className="h-3 rounded-full bg-soft" style={{ width: detail }} />
          </span>
        </div>
      ))}
    </div>
  );
}
