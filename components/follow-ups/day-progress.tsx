import { ShopDrawing } from "@/components/follow-ups/shop-drawing";

type DayProgressProps = { done: number; left: number; name: string | null };

/** How far along the day is, and a small celebration once nobody is waiting. */
export function DayProgress({ done, left, name }: DayProgressProps) {
  if (left > 0) {
    const total = done + left;
    return (
      <div className="px-4 pt-3.5 sm:px-6">
        <p className="look-body num text-ink-2">
          {done} of {total} done today
        </p>
        <div aria-hidden="true" className="mt-1.5 h-1.5 overflow-hidden rounded-full bg-soft">
          <div className="h-full origin-left rounded-full bg-accent-500 transition-transform duration-240 ease-in-out" style={{ transform: `scaleX(${done / total})` }} />
        </div>
      </div>
    );
  }
  return (
    <div className="mx-auto flex max-w-80 animate-fade flex-col items-center px-2 pt-6 pb-5 text-center">
      {done > 0 && <ShopDrawing celebrate />}
      <p className="look-name text-balance text-accent-700">
        Everybody has heard from you.{name && ` Well done, ${name}.`}
      </p>
      {done > 0 && <p className="look-body num text-ink-2">{done === 1 ? "1 person" : `All ${done}`} done today</p>}
    </div>
  );
}
