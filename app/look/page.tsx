import type { Metadata } from "next";
import { Nunito } from "next/font/google";
import { notFound } from "next/navigation";
import { LookPreview } from "@/app/look/preview";

const nunito = Nunito({ variable: "--font-nunito", subsets: ["latin"] });

export const metadata: Metadata = { title: "New look", robots: { index: false } };

/** The new shared pieces, with made-up people. Only on this computer: the live site answers "not found". */
export default function LookPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div data-look="new" className={`${nunito.variable} min-h-svh overflow-x-clip pb-44 sm:pb-28`}>
      <LookPreview />
    </div>
  );
}
