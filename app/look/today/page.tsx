import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { LookPreview } from "@/app/look/today/preview";

export const metadata: Metadata = { title: "Shared pieces", robots: { index: false } };

/** The new shared pieces, with made-up people. Only on this computer: the live site answers "not found". */
export default function LookPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <div className="min-h-svh overflow-x-clip pb-44 sm:pb-28">
      <LookPreview />
    </div>
  );
}
