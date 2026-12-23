import { ShopDrawing } from "@/components/follow-ups/shop-drawing";

const PARTS = 12;

/** How far along the day is, in short bars like WhatsApp's status. Goes in the green bar. */
export function DayProgress({ done, left }: { done: number; left: number }) {
  // Before the first one is done there is no progress to show, only work.
  if (done === 0 || left === 0) return null;
  const total = done + left;
  // One bar for each person; on a very long day, each bar stands for a few.
  const parts = Math.min(total, PARTS);
  const filled = Math.max(1, Math.floor((done / total) * parts));
  return (
    <div className="flex animate-fade items-center gap-3">
      <p className="num shrink-0 text-sm font-extrabold">
        {done} of {total} done today
      </p>
      <div aria-hidden="true" className="flex flex-1 gap-1">
        {Array.from({ length: parts }, (_, part) => (
          <span key={part} className="relative h-1 flex-1 overflow-hidden rounded-full bg-header-current">
            <span className={`absolute inset-0 origin-left bg-header-sub transition-transform duration-240 ease-in-out ${part < filled ? "" : "scale-x-0"}`} />
          </span>
        ))}
      </div>
    </div>
  );
}

/** Nobody is waiting. A small celebration if that took some work today. */
export function DayCleared({ done, name }: { done: number; name: string | null }) {
  return (
    <div className="mx-auto flex max-w-80 animate-fade flex-col items-center px-2 pt-6 pb-5 text-center">
      {done > 0 && <ShopDrawing moment="cleared" />}
      <p className="look-name text-balance text-green-900">
        Everybody has heard from you.{name && ` Well done, ${name}.`}
      </p>
      {done > 0 && <p className="look-body num text-ink-2">{done === 1 ? "1 person" : `All ${done}`} done today</p>}
    </div>
  );
}
