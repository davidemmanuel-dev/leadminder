import type { Metadata } from "next";
import Link from "next/link";
import { ThemePicker } from "@/components/theme";

export const metadata: Metadata = { title: "More" };

const LINKS = [
  { href: "/team", label: "Team", hint: "Invite people and choose what they can do" },
  { href: "/profile", label: "Your profile", hint: "Your name and password" },
];

export default function MorePage() {
  return (
    <div className="max-w-xl space-y-8">
      <h1 className="text-3xl font-bold">More</h1>
      <ul className="divide-y divide-line rounded-xl border border-line">
        {LINKS.map(({ href, label, hint }) => (
          <li key={href}>
            <Link href={href} className="block p-4 hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent">
              <span className="block font-semibold">{label}</span>
              <span className="text-sm text-muted">{hint}</span>
            </Link>
          </li>
        ))}
      </ul>
      <ThemePicker />
      <form action="/auth/signout" method="post">
        <button
          type="submit"
          className="min-h-11 rounded-lg border border-line-strong px-4 font-medium hover:bg-surface focus-visible:outline-2 focus-visible:outline-accent"
        >
          Sign out
        </button>
      </form>
    </div>
  );
}
