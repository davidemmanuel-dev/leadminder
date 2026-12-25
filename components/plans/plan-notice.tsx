import Link from "next/link";

/** Shown where a full plan stops someone, with the way to the Plan page. */
export function PlanNotice({ children }: { children: React.ReactNode }) {
  return (
    <div role="status" className="flex flex-col gap-2 rounded-[14px] bg-soft px-4 py-3 text-[15px] text-ink sm:flex-row sm:items-center sm:justify-between">
      <p className="font-semibold">{children}</p>
      <Link href="/more/plan" className="pill shrink-0 self-start sm:self-auto">
        See plans
      </Link>
    </div>
  );
}
