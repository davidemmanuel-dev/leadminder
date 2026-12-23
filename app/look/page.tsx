import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LookPreview } from "@/app/look/preview";
import { nunito } from "@/components/look/font";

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
