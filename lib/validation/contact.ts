import { z } from "zod";
import { cleanPhone } from "@/lib/format/phone";
import { emailSchema } from "@/lib/validation/auth";

export const LIFECYCLES = ["lead", "customer", "inactive"] as const;
export type Lifecycle = (typeof LIFECYCLES)[number];

export const LIFECYCLE_LABELS: Record<Lifecycle, string> = {
  lead: "New lead",
  customer: "Customer",
  inactive: "Inactive",
};

export const LIFECYCLE_DOTS: Record<Lifecycle, string> = {
  lead: "var(--gold-500)",
  customer: "var(--green-500)",
  inactive: "var(--ink-3)",
};

/** The usual ways people find a business; any short text is accepted. */
export const SOURCE_SUGGESTIONS = ["Referral", "WhatsApp", "Instagram", "Facebook", "Walk-in", "Other"];

/** Turns "" into undefined so optional fields can be left blank. */
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (max: number, label: string) =>
  z.preprocess(
    blankToUndefined,
    z.string().trim().max(max, `${label} must be ${max} characters or fewer.`).optional(),
  );

export const MONTHS = ["January", "February", "March", "April", "May", "June", "July", "August", "September", "October", "November", "December"];
/** Days in each month; February has 29 so a 29 February birthday can be kept. */
const MONTH_DAYS = [31, 29, 31, 30, 31, 30, 31, 31, 30, 31, 30, 31];

const optionalWhole = (max: number) =>
  z.preprocess((v) => (blankToUndefined(v) === undefined ? undefined : Number(v)), z.number().int().min(1).max(max).optional());

/** "12 March", for a birthday. */
export function birthdayLabel(month: number, day: number) {
  return `${day} ${MONTHS[month - 1]}`;
}

const contactObject = z.object({
  fullName: z
    .string({ error: "Enter the client's name." })
    .trim()
    .min(1, "Enter the client's name.")
    .max(200, "Use no more than 200 characters."),
  email: z.preprocess(blankToUndefined, emailSchema.optional()),
  phone: z.preprocess(
    blankToUndefined,
    z
      .string()
      .trim()
      .min(4, "Enter a phone number, like +234 803 123 4567.")
      .max(40, "That phone number is too long.")
      .regex(/^\+?[0-9 ()./-]+$/, "Use digits, spaces and + ( ) - only, like +234 803 123 4567.")
      .optional(),
  ),
  companyName: optionalText(200, "Company"),
  source: optionalText(100, "Source"),
  lifecycle: z.enum(LIFECYCLES, { error: "Choose a status." }),
  notes: optionalText(5000, "Notes"),
  ownerId: z.preprocess(blankToUndefined, z.uuid({ error: "Choose a teammate from the list." }).optional()),
  // Birthday without a year: people often don't want to give it.
  birthdayMonth: optionalWhole(12),
  birthdayDay: optionalWhole(31),
});

export const contactSchema = contactObject.superRefine((input, ctx) => {
  const { birthdayMonth: month, birthdayDay: day } = input;
  if (month === undefined && day === undefined) return;
  if (month === undefined) ctx.addIssue({ code: "custom", path: ["birthdayMonth"], message: "Choose the month too." });
  else if (day === undefined) ctx.addIssue({ code: "custom", path: ["birthdayDay"], message: "Choose the day too." });
  else if (day > MONTH_DAYS[month - 1]) ctx.addIssue({ code: "custom", path: ["birthdayDay"], message: `${MONTHS[month - 1]} has only ${MONTH_DAYS[month - 1]} days.` });
});

export type ContactInput = z.infer<typeof contactSchema>;

export const CONTACT_FIELDS = [
  "fullName",
  "email",
  "phone",
  "companyName",
  "source",
  "lifecycle",
  "notes",
  "ownerId",
  "birthdayMonth",
  "birthdayDay",
] as const;

/** Shape of the database row's editable columns. */
export function toContactRow(input: ContactInput) {
  return {
    full_name: input.fullName,
    email: input.email ?? null,
    phone: input.phone ? cleanPhone(input.phone) : null,
    company_name: input.companyName ?? null,
    source: input.source ?? null,
    lifecycle: input.lifecycle,
    notes: input.notes ?? null,
    owner_id: input.ownerId ?? null,
    birthday_month: input.birthdayMonth ?? null,
    birthday_day: input.birthdayDay ?? null,
  };
}

export const contactFiltersSchema = z.object({
  q: z.preprocess((v) => (typeof v === "string" ? v.slice(0, 100) : undefined), z.string().optional()),
  status: z.preprocess((v) => (LIFECYCLES as readonly string[]).includes(v as string) ? v : undefined, z.enum(LIFECYCLES).optional()),
  tag: z.preprocess((v) => (typeof v === "string" && v.trim() && v.length <= 30 ? v.trim() : undefined), z.string().optional()),
  page: z.preprocess((v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
  }, z.number()),
});

export type ContactFilters = z.infer<typeof contactFiltersSchema>;

/**
 * Makes search text safe to put inside a PostgREST `or=(...ilike...)` filter:
 * removes the characters that have meaning there (, ( ) " \) and the LIKE
 * wildcards (% _ *), and squeezes spaces.
 */
export function sanitizeSearch(text: string | undefined): string {
  return (text ?? "").replace(/[,()"\\%_*]/g, " ").replace(/\s+/g, " ").trim();
}
