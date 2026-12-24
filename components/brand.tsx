import Link from "next/link";

/** The LeadMinder wordmark. `onDark` is for the black sidebar, which stays black in both themes. */
export function Brand({ href = "/", onDark = false }: { href?: string; onDark?: boolean }) {
  return (
    <Link href={href} className={`text-2xl font-bold tracking-tight ${onDark ? "text-white" : "text-ink"}`}>
      Lead<span className={onDark ? "text-violet-400" : "text-accent"}>Minder</span>
    </Link>
  );
}
