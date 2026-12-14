import Link from "next/link";

export function Brand({ href = "/" }: { href?: string }) {
  return (
    <Link href={href} className="text-2xl font-bold tracking-tight text-white">
      Lead<span className="text-violet-400">Minder</span>
    </Link>
  );
}
