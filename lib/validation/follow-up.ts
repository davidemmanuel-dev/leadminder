import { z } from "zod";
import { isIsoDate } from "@/lib/validation/deal";

/** Quick answers to "when should you follow up next?", in days from today. */
export const NEXT_CHOICES = [
  { value: "1", label: "Tomorrow" },
  { value: "3", label: "In 3 days" },
  { value: "7", label: "Next week" },
] as const;

const DAYS = ["0", "1", "3", "7"] as const;

/** The follow-up made together with a new client; "none" makes none. */
export const firstFollowUpSchema = z.enum([...DAYS, "none"]).catch("none");
export const DEFAULT_FOLLOW_UP_TITLE = "Get in touch";

/** Adds days to a calendar date (YYYY-MM-DD). Works in UTC, so clock changes can't shift the day. */
export function addDays(date: string, days: number) {
  const d = new Date(`${date}T00:00:00Z`);
  d.setUTCDate(d.getUTCDate() + days);
  return d.toISOString().slice(0, 10);
}

export type Due = { due_on: string; due_time: string | null };
export type Now = { today: string; time: string };

/** Whether a follow-up is late, due today, or still to come, on the business's own clock. */
export function dueState(due: Due, now: Now): "late" | "today" | "upcoming" {
  if (due.due_on < now.today) return "late";
  if (due.due_on > now.today) return "upcoming";
  return due.due_time && due.due_time < now.time ? "late" : "today";
}

/** Says when something is due the way a person would: "2 days late", "Today at 14:00". */
export function dueLabel(due: Due, now: Now) {
  const days = Math.round((Date.parse(due.due_on) - Date.parse(now.today)) / 86_400_000);
  const at = due.due_time ? ` at ${due.due_time}` : "";
  if (days < 0) return days === -1 ? "1 day late" : `${-days} days late`;
  if (days === 0) return dueState(due, now) === "late" ? `Late, was due${at}` : `Today${at}`;
  if (days === 1) return `Tomorrow${at}`;
  if (days <= 7) return `In ${days} days${at}`;
  const date = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: "UTC" }).format(Date.parse(due.due_on));
  return `${date}${at}`;
}

/** The same label in the middle of a sentence: "Website quote, today at 14:00". */
export function dueLabelInline(due: Due, now: Now) {
  const label = dueLabel(due, now);
  return label[0].toLowerCase() + label.slice(1);
}

const blankToUndefined = (value: unknown) => (typeof value === "string" && value.trim() === "" ? undefined : value);
const optionalText = z.preprocess(
  blankToUndefined,
  z.string().trim().max(2000, "Use no more than 2,000 characters.").optional(),
);
const date = z.string({ error: "Choose a date." }).refine(isIsoDate, "Choose a date.");

const editable = {
  title: z
    .string({ error: "Say what it's about." })
    .trim()
    .min(1, "Say what it's about.")
    .max(200, "Use no more than 200 characters."),
  dueOn: date,
  dueTime: z.preprocess(
    blankToUndefined,
    z.string().regex(/^([01]\d|2[0-3]):[0-5]\d$/, "Enter a time like 14:30.").optional(),
  ),
  notes: optionalText,
  assigneeId: z.preprocess(blankToUndefined, z.uuid({ error: "Choose a teammate from the list." }).optional()),
};

export const updateFollowUpSchema = z.object(editable);
export const newFollowUpSchema = z.object({
  ...editable,
  contactId: z.uuid({ error: "Choose who to follow up with." }),
  dealId: z.preprocess(blankToUndefined, z.uuid().optional()),
});

export const FOLLOW_UP_FIELDS = ["title", "dueOn", "dueTime", "notes", "assigneeId", "contactId", "dealId"] as const;

/** Shape of the database row's editable columns. */
export function toFollowUpRow(input: z.infer<typeof updateFollowUpSchema>) {
  return {
    title: input.title,
    due_on: input.dueOn,
    due_time: input.dueTime ?? null,
    notes: input.notes ?? null,
    assignee_id: input.assigneeId ?? null,
  };
}

/** Finishing a follow-up: what happened, and when to get in touch next. */
export const completeSchema = z
  .object({
    followUpId: z.uuid(),
    outcome: optionalText,
    next: z.enum(["1", "3", "7", "date", "none"], { error: "Choose when to follow up next." }),
    nextDate: z.preprocess(blankToUndefined, z.string().optional()),
  })
  .superRefine((input, ctx) => {
    if (input.next === "date" && !(input.nextDate && isIsoDate(input.nextDate))) {
      ctx.addIssue({ code: "custom", path: ["nextDate"], message: "Choose a date." });
    }
  });

export function nextDueOn(input: z.infer<typeof completeSchema>, today: string): string | undefined {
  if (input.next === "none") return undefined;
  return input.next === "date" ? input.nextDate : addDays(today, Number(input.next));
}

/** Pages that finishing a follow-up can return to. Anything else goes to Today. */
export function returnPath(value: unknown) {
  return typeof value === "string" && /^\/contacts\/[0-9a-f-]{36}$/.test(value) ? value : "/today";
}
