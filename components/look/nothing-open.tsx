import { MomentPhoto } from "@/components/follow-ups/moment-photo";

/** On a computer, the empty right side next to a list. Phones never show it. */
export function NothingOpen({ children }: { children: React.ReactNode }) {
  return (
    <div className="split-empty hidden flex-col items-center justify-center gap-4 border-l border-line pb-16 lg:flex">
      <MomentPhoto />
      <p className="look-body max-w-[280px] text-center text-balance text-ink-2">{children}</p>
    </div>
  );
}
