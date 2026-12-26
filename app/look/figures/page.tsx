import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { DeskHeader } from "@/components/desk/desk";
import { QuotationFigures, TodayFigures } from "@/components/desk/figures";
import type { Figures } from "@/lib/figures/figures";

export const metadata: Metadata = { title: "Figures", robots: { index: false } };

const EMPTY: Figures = {
  today: "2026-12-26",
  month_starts: "2026-12-01",
  open: [],
  won_month: [],
  late_follow_ups: 0,
  new_leads_week: 0,
  quotes_waiting: [],
  quotes_draft: 0,
  quotes_past: 0,
};

const BUSY: Figures = {
  ...EMPTY,
  open: [{ currency: "NGN", count: 7, total: "4850000.00" }],
  won_month: [{ currency: "NGN", count: 3, total: "1250000.50" }],
  late_follow_ups: 2,
  new_leads_week: 5,
  quotes_waiting: [{ currency: "NGN", count: 4, total: "2300000.00" }],
  quotes_draft: 1,
  quotes_past: 1,
};

/** The figures on Today and Quotations, with made-up numbers. Only on this computer: the live site answers "not found". */
export default function FiguresPage() {
  if (process.env.NODE_ENV === "production") notFound();
  return (
    <main id="content" className="desk-page w-full pb-24">
      {[
        { name: "A busy business", figures: BUSY },
        { name: "A new business", figures: EMPTY },
      ].map(({ name, figures }) => (
        <div key={name} className="page-top px-4 sm:px-6">
          <DeskHeader title={`Today: ${name}`} />
          <TodayFigures figures={figures} currency="NGN" />
          <DeskHeader title={`Quotations: ${name}`} />
          <QuotationFigures figures={figures} currency="NGN" />
        </div>
      ))}
    </main>
  );
}
