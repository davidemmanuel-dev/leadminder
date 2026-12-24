import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Ideas } from "@/app/look/ideas";
import "../ideas.css";

export const metadata: Metadata = { title: "Two versions to choose from", robots: { index: false } };

/** Working sketches with made-up people, to choose from. Only on this computer: the live site answers "not found". */
export default function LookPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Ideas />;
}
