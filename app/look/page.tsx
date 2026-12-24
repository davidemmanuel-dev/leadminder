import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Colours } from "@/app/look/colours";
import "./ideas.css";
import "./colours.css";

export const metadata: Metadata = { title: "Colours to choose from", robots: { index: false } };

/** Three sets of colours on made-up screens. Only on this computer: the live site answers "not found". */
export default function LookPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return <Colours />;
}
