/** A wait with words, for things that take more than a moment. */
export function Spinner({ title, hint }: { title: string; hint: string }) {
  return (
    <div role="status" className="flex animate-fade flex-col items-center gap-4 py-16 text-center">
      <svg aria-hidden="true" viewBox="0 0 40 40" className="size-10 animate-spin fill-none" strokeWidth="4" strokeLinecap="round">
        <circle cx="20" cy="20" r="16" className="stroke-line" />
        <path d="M20 4a16 16 0 0 1 16 16" className="stroke-accent-500" />
      </svg>
      <p className="num text-[17px] font-bold wrap-anywhere">{title}</p>
      <p className="text-sm text-ink-2">{hint}</p>
    </div>
  );
}
