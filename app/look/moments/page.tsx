import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { MomentPhoto, type Moment } from "@/components/follow-ups/moment-photo";
import { ThemePicker } from "@/components/theme";

export const metadata: Metadata = { title: "Special moments", robots: { index: false } };

const MOMENTS: [Moment, string][] = [
  ["first", "First client"],
  ["won", "Deal won"],
  ["imported", "Import finished"],
  ["cleared", "Day cleared"],
];

/** The four drawings side by side. Only on this computer: the live site answers "not found". */
export default function MomentsPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="content" className="mx-auto max-w-[640px] px-4 py-6 sm:px-6">
      <h1 className="look-title">Special moments</h1>
      <ul className="mt-4 grid gap-8 sm:grid-cols-2">
        {MOMENTS.map(([moment, name]) => (
          <li key={moment} className="flex flex-col items-center gap-2 text-center">
            <MomentPhoto moment={moment} />
            <p className="look-name">{name}</p>
          </li>
        ))}
      </ul>
      <ThemePicker />
      <Link href="/look" className="link inline-flex min-h-11 items-center">Back to the colours</Link>
    </main>
  );
}
