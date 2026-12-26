import { z } from "zod";
import { formatMoney } from "@/lib/format/money";

const amounts = z.array(z.object({ currency: z.string(), count: z.coerce.number(), total: z.string() }));

export const figuresRow = z.object({
  today: z.string(),
  month_starts: z.string(),
  open: amounts,
  won_month: amounts,
  late_follow_ups: z.coerce.number(),
  new_leads_week: z.coerce.number(),
  quotes_waiting: amounts,
  quotes_draft: z.coerce.number(),
  quotes_past: z.coerce.number(),
});

export type Figures = z.infer<typeof figuresRow>;
export type Amounts = Figures["open"];

/**
 * Money from the database, one total per currency ("₦150,000 + $20"), or zero in the
 * business's currency when there is none. Only formats: the totals were added up in
 * Postgres (ADR 0004).
 */
export function moneyText(amounts: Amounts, currency: string) {
  return amounts.length ? amounts.map((row) => formatMoney(row.total, row.currency)).join(" + ") : formatMoney("0", currency);
}

/** The same money written short ("₦4.9M"), for the narrow row of figures on phones. */
export function shortMoneyText(amounts: Amounts, currency: string) {
  return amounts.length
    ? amounts.map((row) => formatMoney(row.total, row.currency, { compact: true })).join(" + ")
    : formatMoney("0", currency, { compact: true });
}

/** How many things the totals cover (whole counts, not money). */
export function countOf(amounts: Amounts) {
  return amounts.reduce((sum, row) => sum + row.count, 0);
}

/** "1 deal", "3 deals". */
export function plural(count: number, one: string, many = `${one}s`) {
  return `${count} ${count === 1 ? one : many}`;
}
