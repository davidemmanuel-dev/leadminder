/**
 * Formats a calendar date stored without a time (YYYY-MM-DD), e.g. "31 Jan 2027".
 * Read as UTC so the day never shifts with the viewer's or server's time zone.
 */
export function formatDateOnly(date: string) {
  return new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(new Date(`${date}T00:00:00Z`));
}

/** Today's date (YYYY-MM-DD) in a time zone, for "is this date overdue?" checks. */
export function todayIn(timeZone: string, now = new Date()) {
  // en-CA formats dates as YYYY-MM-DD.
  return new Intl.DateTimeFormat("en-CA", { timeZone, year: "numeric", month: "2-digit", day: "2-digit" }).format(now);
}
