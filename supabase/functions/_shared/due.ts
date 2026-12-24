// When something is due, said the way a person would. Used by the app and by
// the morning summary email (a Supabase Edge Function), so both always agree.
// Keep this file free of imports: the two run in different environments.

export type Due = { due_on: string; due_time: string | null };
/** The business's own date (YYYY-MM-DD) and clock time (HH:MM). */
export type Now = { today: string; time: string };

const DAY_MS = 86_400_000;
const format = (date: string, options: Intl.DateTimeFormatOptions) =>
  // Read as UTC so the day never shifts with anyone's time zone.
  new Intl.DateTimeFormat("en-GB", { ...options, timeZone: "UTC" }).format(Date.parse(`${date}T00:00:00Z`));

/** Adds days to a calendar date (YYYY-MM-DD). Works in UTC, so clock changes can't shift the day. */
export function addDays(date: string, days: number) {
  return new Date(Date.parse(`${date}T00:00:00Z`) + days * DAY_MS).toISOString().slice(0, 10);
}

/** Whether a follow-up is late, due today, or still to come, on the business's own clock. */
export function dueState(due: Due, now: Now): "late" | "today" | "upcoming" {
  if (due.due_on < now.today) return "late";
  if (due.due_on > now.today) return "upcoming";
  return due.due_time && due.due_time < now.time ? "late" : "today";
}

/** "14:30" as "2:30 pm". */
export function clockLabel(time: string) {
  const [hours, minutes] = time.split(":");
  const h = Number(hours);
  return `${h % 12 || 12}:${minutes} ${h < 12 ? "am" : "pm"}`;
}

/** "Sat 26 Dec", with the year only when it isn't this one. */
export function shortDay(date: string, today: string) {
  const day = `${format(date, { weekday: "short" })} ${format(date, { day: "numeric" })} ${format(date, { month: "short" })}`;
  return date.slice(0, 4) === today.slice(0, 4) ? day : `${day} ${date.slice(0, 4)}`;
}

/** "Wednesday 23 December" */
export function longDay(date: string) {
  return `${format(date, { weekday: "long" })} ${format(date, { day: "numeric" })} ${format(date, { month: "long" })}`;
}

/** "Late · since Mon", "10:00 am", "Any time today", "Tomorrow, 9:00 am", "Sat 26 Dec". */
export function dueLabel(due: Due, now: Now) {
  const time = due.due_time ? clockLabel(due.due_time) : null;
  const days = Math.round((Date.parse(due.due_on) - Date.parse(now.today)) / DAY_MS);
  if (dueState(due, now) === "late") {
    if (days === 0) return `Late · was due ${time}`;
    if (days === -1) return "Late · since yesterday";
    return `Late · since ${days > -7 ? format(due.due_on, { weekday: "short" }) : shortDay(due.due_on, now.today)}`;
  }
  if (days === 0) return time ?? "Any time today";
  const day = days === 1 ? "Tomorrow" : shortDay(due.due_on, now.today);
  return time ? `${day}, ${time}` : day;
}
