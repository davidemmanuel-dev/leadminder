import { z } from "zod";
import { isIsoDate, normalizeAmount } from "@/lib/validation/deal";

export const QUOTATION_STATUSES = ["draft", "sent", "accepted", "rejected", "expired"] as const;
export type QuotationStatus = (typeof QUOTATION_STATUSES)[number];

export const STATUS_LABELS: Record<QuotationStatus, string> = {
  draft: "Draft",
  sent: "Sent",
  accepted: "Accepted",
  rejected: "Rejected",
  expired: "Expired",
};

/** "7.50" → "7.5", "3.000" → "3", "250000.00" → "250000": how a person writes it. */
export function plainNumber(text: string) {
  return text.includes(".") ? text.replace(/0+$/, "").replace(/\.$/, "") : text;
}

/** "Q-0001". */
export function quotationNumber(number: number) {
  return `Q-${String(number).padStart(4, "0")}`;
}

/**
 * What to show: a sent quotation past its "valid until" date reads as expired,
 * even before anyone marks it so.
 */
export function shownStatus(status: QuotationStatus, validUntil: string | null, today: string): QuotationStatus {
  return status === "sent" && validUntil !== null && validUntil < today ? "expired" : status;
}

/** Accepted and rejected quotations are final: their items can't change. */
export function isFinal(status: QuotationStatus) {
  return status === "accepted" || status === "rejected";
}

/**
 * Reads a quantity such as "3" or "1.5" into a plain decimal string. Like
 * money, it stays a string (ADR 0004). At most 3 decimals and 9 whole digits
 * (numeric(12,3)); never zero.
 */
export function normalizeQuantity(text: string): string | null {
  const cleaned = text.trim().replace(/[\s,]/g, "");
  const match = /^(\d{1,9})(?:\.(\d{1,3}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  const value = match[2] ? `${whole}.${match[2]}` : whole;
  return /[1-9]/.test(value) ? value : null;
}

/** A percentage such as "7.5": 0 to 100, at most 2 decimals. */
export function normalizePercent(text: string): string | null {
  const cleaned = text.trim().replace(/%$/, "").trim();
  const match = /^(\d{1,3})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  const value = match[2] ? `${whole}.${match[2]}` : whole;
  return Number(whole) > 100 || (Number(whole) === 100 && /[1-9]/.test(match[2] ?? "")) ? null : value;
}

const blankToNull = (value: unknown) => (typeof value === "string" && value.trim() === "" ? null : value);

export const itemSchema = z.object({
  description: z
    .string({ error: "Say what the item is." })
    .trim()
    .min(1, "Say what the item is.")
    .max(500, "Use no more than 500 characters."),
  quantity: z
    .string()
    .transform((text, ctx) => {
      const value = normalizeQuantity(text || "1");
      if (!value) ctx.addIssue({ code: "custom", message: "Enter how many, like 1 or 2.5." });
      return value ?? "";
    }),
  unitPrice: z.string().transform((text, ctx) => {
    const value = normalizeAmount(text);
    if (!value) ctx.addIssue({ code: "custom", message: "Enter a price like 250000 or 1500.50, with no currency sign." });
    return value ?? "";
  }),
});

export const quotationSchema = z
  .object({
    title: z
      .string({ error: "Give the quotation a short title." })
      .trim()
      .min(1, "Give the quotation a short title.")
      .max(200, "Use no more than 200 characters."),
    validUntil: z.preprocess(
      blankToNull,
      z
        .string()
        .refine(isIsoDate, "Choose a real date.")
        .nullable(),
    ),
    notes: z.preprocess(blankToNull, z.string().trim().max(2000, "Use no more than 2000 characters.").nullable()),
    discountType: z.enum(["none", "amount", "percent"]),
    discountValue: z.string(),
    taxName: z.preprocess((v) => (typeof v === "string" && v.trim() ? v : "VAT"), z.string().trim().max(40, "Use no more than 40 characters.")),
    taxRate: z.string().transform((text, ctx) => {
      const value = normalizePercent(text || "0");
      if (!value) ctx.addIssue({ code: "custom", message: "Enter a rate from 0 to 100, like 7.5." });
      return value ?? "0";
    }),
  })
  .transform((data, ctx) => {
    let discount = "0";
    if (data.discountType === "amount") {
      discount = normalizeAmount(data.discountValue || "0") ?? "";
      if (!discount) ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Enter an amount like 20000, with no currency sign." });
    } else if (data.discountType === "percent") {
      discount = normalizePercent(data.discountValue || "0") ?? "";
      if (!discount) ctx.addIssue({ code: "custom", path: ["discountValue"], message: "Enter a percentage from 0 to 100." });
    }
    return { ...data, discountValue: discount };
  });

export type QuotationInput = z.output<typeof quotationSchema>;
export const QUOTATION_FIELDS = ["title", "validUntil", "notes", "discountType", "discountValue", "taxName", "taxRate"] as const;
export const ITEM_FIELDS = ["description", "quantity", "unitPrice"] as const;
