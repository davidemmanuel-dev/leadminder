import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="text-2xl font-bold tracking-tight text-ink">
      Lead<span className="text-accent">Minder</span>
    </Link>
  );
}
