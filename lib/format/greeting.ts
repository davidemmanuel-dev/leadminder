import { clockLabel, dueLabel, dueState, shortDay, type Due, type Now } from "@/supabase/functions/_shared/due";

const daysBetween = (from: string, to: string) => Math.round((Date.parse(to) - Date.parse(from)) / 86_400_000);
const weekday = (date: string) => new Intl.DateTimeFormat("en-GB", { weekday: "long", timeZone: "UTC" }).format(Date.parse(date));

/** From the business's own clock (HH:MM). */
export function greeting(time: string) {
  const hour = Number(time.slice(0, 2));
  return hour < 12 ? "Good morning" : hour < 17 ? "Good afternoon" : "Good evening";
}

/** Finishes "waiting on you since…": yesterday, Monday, last week, or a date. Null when it's only since earlier today. */
export function waitingSince(dueOn: string, today: string) {
  const days = daysBetween(dueOn, today);
  if (days <= 0) return null;
  if (days === 1) return "yesterday";
  if (days < 7) return weekday(dueOn);
  return days < 14 ? "last week" : shortDay(dueOn, today);
}

/** The short words on the right of a row on Today: "2 days late", "10:00 am", "Saturday". */
export function whenLabel(due: Due, now: Now) {
  const days = daysBetween(now.today, due.due_on);
  if (dueState(due, now) === "late") {
    if (days === 0) return `Was due ${clockLabel(due.due_time!)}`;
    if (days >= -3) return `${-days} ${days === -1 ? "day" : "days"} late`;
    if (days > -7) return `Since ${weekday(due.due_on)}`;
    return `Since ${shortDay(due.due_on, now.today)}`;
  }
  if (days < 2 || days > 6) return dueLabel(due, now);
  return due.due_time ? `${weekday(due.due_on)}, ${clockLabel(due.due_time)}` : weekday(due.due_on);
}
