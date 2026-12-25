import { z } from "zod";
import { normalizeAmount } from "@/lib/validation/deal";

/** One product or service in the price list (20261225140000_price_list.sql has the same limits). */
export const priceItemSchema = z.object({
  name: z.string({ error: "Say what it is." }).trim().min(1, "Say what it is.").max(200, "Use no more than 200 characters."),
  unitPrice: z.string().transform((text, ctx) => {
    const value = normalizeAmount(text);
    if (!value) ctx.addIssue({ code: "custom", message: "Enter a price like 15000 or 2500.50, with no currency sign." });
    return value ?? "";
  }),
  note: z
    .string()
    .trim()
    .max(300, "Use no more than 300 characters.")
    .optional()
    .transform((value) => value || null),
});

export type PriceItemInput = z.input<typeof priceItemSchema>;

/** What goes on a quotation line: the name, then the details when there are some. */
export function quoteLineFor(item: { name: string; note: string | null }) {
  return item.note ? `${item.name}, ${item.note}` : item.name;
}
