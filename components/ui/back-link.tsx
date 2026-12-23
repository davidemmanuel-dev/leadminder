import Link from "next/link";
import { Icon } from "@/components/ui/icon";

export function BackLink({ href, children }: { href: string; children: React.ReactNode }) {
  return (
    <Link href={href} className="-ml-1.5 inline-flex min-h-11 items-center gap-1 self-start rounded-lg px-1.5 font-semibold text-accent-500">
      <Icon name="back" weight={2.4} />
      {children}
    </Link>
  );
}
