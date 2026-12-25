import type { Repeat } from "@/lib/validation/follow-up";

/** Adds months to a YYYY-MM-DD date, landing on the month's last day when it is shorter (31 Jan → 28 Feb), like Postgres. */
function addMonths(date: string, months: number) {
  const [y, m, d] = date.split("-").map(Number);
  const first = new Date(Date.UTC(y, m - 1 + months, 1));
  const last = new Date(Date.UTC(first.getUTCFullYear(), first.getUTCMonth() + 1, 0)).getUTCDate();
  first.setUTCDate(Math.min(d, last));
  return first.toISOString().slice(0, 10);
}

function addDaysTo(date: string, days: number) {
  const [y, m, d] = date.split("-").map(Number);
  return new Date(Date.UTC(y, m - 1, d + days)).toISOString().slice(0, 10);
}

/**
 * When a repeating follow-up comes back: one step after it was due, moved on in steps until it
 * isn't in the past. The same rule as private.next_repeat in 20261225180000_birthdays_repeats.sql.
 */
export function nextRepeat(due: string, every: Repeat, today: string) {
  for (let n = 1; n <= 520; n++) {
    const next = every === "week" ? addDaysTo(due, 7 * n) : every === "2weeks" ? addDaysTo(due, 14 * n) : addMonths(due, every === "month" ? n : 3 * n);
    if (next > today) return next;
  }
  return null;
}
