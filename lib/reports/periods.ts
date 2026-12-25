export const PERIODS = ["this_month", "last_month", "last_3_months", "this_year"] as const;
export type Period = (typeof PERIODS)[number];

export const PERIOD_LABELS: Record<Period, string> = {
  this_month: "This month",
  last_month: "Last month",
  last_3_months: "3 months",
  this_year: "This year",
};

/** What the period before is called, for "compared with". */
export const BEFORE_LABELS: Record<Period, string> = {
  this_month: "last month",
  last_month: "the month before",
  last_3_months: "the 3 months before",
  this_year: "last year",
};

export function isPeriod(value: unknown): value is Period {
  return typeof value === "string" && (PERIODS as readonly string[]).includes(value);
}

/** Win rate as a whole percent, or null when nothing was closed. */
export function winRate(won: number, lost: number) {
  return won + lost === 0 ? null : Math.round((won / (won + lost)) * 100);
}

/** "Jul" from "2026-07". */
export function monthLabel(month: string) {
  const [year, number] = month.split("-").map(Number);
  return new Intl.DateTimeFormat("en-GB", { month: "short", timeZone: "UTC" }).format(Date.UTC(year, number - 1, 1));
}

/** Up, down or the same, comparing two exact money strings or counts. */
export function trend(now: string | number, before: string | number): "up" | "down" | "same" {
  const a = Number(now);
  const b = Number(before);
  return a > b ? "up" : a < b ? "down" : "same";
}
