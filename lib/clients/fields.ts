import { z } from "zod";
import { isIsoDate } from "@/lib/validation/deal";

/**
 * Tags and extra details on clients (20261225160000_client_tags_details.sql has the same limits).
 * A business chooses up to 10 extra details; each client's answers are kept as text, keyed by
 * the detail's id, so renaming a detail keeps every answer.
 */
export const FIELD_KINDS = ["text", "number", "date", "choice"] as const;
export type FieldKind = (typeof FIELD_KINDS)[number];
export const FIELD_KIND_LABELS: Record<FieldKind, string> = { text: "Words", number: "A number", date: "A date", choice: "A choice from a list" };
export const FIELD_KIND_HINTS: Record<FieldKind, string> = {
  text: "Like hair type, or a landmark near their house",
  number: "Like chest size in inches, or a budget",
  date: "Like a wedding date or a birthday",
  choice: "Like fabric: Ankara, Lace or Aso-oke",
};

export const MAX_FIELDS = 10;
export const MAX_TAGS = 10;
export const TAG_MAX = 30;
export const LABEL_MAX = 40;
export const ANSWER_MAX = 500;

export type ClientField = { id: string; label: string; kind: FieldKind; choices: string[] };
export type Details = Record<string, string>;

/** Choices typed one per line (or with commas): trimmed, blanks dropped, each once. */
export function splitChoices(text: string) {
  const seen = new Set<string>();
  return text
    .split(/[\n,]/)
    .map((choice) => choice.trim())
    .filter((choice) => choice && !seen.has(choice.toLowerCase()) && seen.add(choice.toLowerCase()));
}

export const fieldSchema = z
  .object({
    label: z.string({ error: "Give the detail a name." }).trim().min(1, "Give the detail a name.").max(LABEL_MAX, `Use no more than ${LABEL_MAX} characters.`),
    kind: z.enum(FIELD_KINDS, { error: "Choose what kind of answer it takes." }),
    choices: z.string().optional().transform((text) => splitChoices(text ?? "")),
  })
  .superRefine((data, ctx) => {
    if (data.kind !== "choice") return;
    if (data.choices.length < 2 || data.choices.length > 12) ctx.addIssue({ code: "custom", path: ["choices"], message: "Give between 2 and 12 choices, one on each line." });
    if (data.choices.some((choice) => choice.length > LABEL_MAX)) ctx.addIssue({ code: "custom", path: ["choices"], message: `Keep each choice to ${LABEL_MAX} characters.` });
  })
  .transform((data) => ({ ...data, choices: data.kind === "choice" ? data.choices : [] }));

/** A number as typed ("1,200.5", "40") made plain for keeping; null if it isn't one. */
export function normalizeNumber(text: string) {
  const cleaned = text.trim().replace(/[\s,]/g, "");
  return /^-?\d{1,12}(\.\d{1,4})?$/.test(cleaned) ? cleaned.replace(/^(-?)0+(?=\d)/, "$1") : null;
}

/**
 * Checks each answer against its detail. Blank answers are left out; answers for details that
 * no longer exist are dropped. Returns the clean answers, or the message for each wrong one.
 */
export function checkDetails(fields: ClientField[], raw: Record<string, string | undefined>): { details: Details; errors: Record<string, string> } {
  const details: Details = {};
  const errors: Record<string, string> = {};
  for (const field of fields) {
    const value = raw[field.id]?.trim() ?? "";
    if (!value) continue;
    if (field.kind === "number") {
      const number = normalizeNumber(value);
      if (number === null) errors[field.id] = "Enter a number, like 40 or 12.5.";
      else details[field.id] = number;
    } else if (field.kind === "date") {
      if (!isIsoDate(value)) errors[field.id] = "Choose a real date.";
      else details[field.id] = value;
    } else if (field.kind === "choice") {
      if (!field.choices.includes(value)) errors[field.id] = "Choose one of the options.";
      else details[field.id] = value;
    } else if (value.length > ANSWER_MAX) {
      errors[field.id] = `Use no more than ${ANSWER_MAX} characters.`;
    } else {
      details[field.id] = value;
    }
  }
  return { details, errors };
}

/** Tags as sent by the form (one per line): trimmed, each once whatever the capitals, at most 10. */
export function cleanTags(text: string | undefined): { tags: string[]; error?: string } {
  const seen = new Set<string>();
  const tags = (text ?? "")
    .split("\n")
    .map((tag) => tag.trim().replace(/\s+/g, " "))
    .filter((tag) => tag && !seen.has(tag.toLowerCase()) && seen.add(tag.toLowerCase()));
  if (tags.some((tag) => tag.length > TAG_MAX)) return { tags, error: `Keep each tag to ${TAG_MAX} characters.` };
  if (tags.length > MAX_TAGS) return { tags, error: `A client can have up to ${MAX_TAGS} tags.` };
  return { tags };
}

/** An answer as shown on the client page. */
export function shownAnswer(field: ClientField, value: string) {
  if (field.kind === "date" && isIsoDate(value)) {
    const [y, m, d] = value.split("-").map(Number);
    return new Date(Date.UTC(y, m - 1, d)).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric", timeZone: "UTC" });
  }
  if (field.kind === "number") {
    const [whole, part] = value.split(".");
    return Number(whole).toLocaleString("en-GB") + (part ? `.${part}` : "");
  }
  return value;
}
