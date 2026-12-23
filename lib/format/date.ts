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

/** The current date and clock time (HH:MM) in a time zone. */
export function nowIn(timeZone: string, now = new Date()) {
  const time = new Intl.DateTimeFormat("en-GB", { timeZone, hour: "2-digit", minute: "2-digit", hourCycle: "h23" }).format(now);
  return { today: todayIn(timeZone, now), time };
}
