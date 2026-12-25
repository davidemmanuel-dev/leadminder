import { z } from "zod";

/** The link's last part: small letters, numbers and dashes, 3 to 40 long, like "ngozi-hair". */
export const SLUG = /^[a-z0-9](?:[a-z0-9-]{1,38}[a-z0-9])$/;

/** A link name made from the business name: "Ngozi Hair Studio" → "ngozi-hair-studio". */
export function slugify(name: string) {
  const slug = name
    .normalize("NFKD")
    .replace(/[\u0300-\u036f]/g, "")
    .toLowerCase()
    .replace(/[^a-z0-9]+/g, "-")
    .replace(/^-+|-+$/g, "")
    .slice(0, 40)
    .replace(/-+$/g, "");
  return slug.length >= 3 ? slug : `${slug || "my"}-business`.slice(0, 40);
}

export const formSettingsSchema = z.object({
  slug: z
    .string()
    .trim()
    .toLowerCase()
    .refine((value) => SLUG.test(value) && !value.includes("--"), "Use 3 to 40 small letters, numbers and dashes, like ngozi-hair."),
  intro: z.preprocess((v) => (typeof v === "string" && v.trim() === "" ? undefined : v), z.string().trim().max(300, "Use 300 characters or fewer.").optional()),
  enabled: z.boolean(),
  askEmail: z.boolean(),
});

/** What the visitor sees when the database refuses a form. */
export const SUBMIT_ERRORS: Record<string, { field?: "fullName" | "phone" | "email" | "need"; message: string }> = {
  form_unavailable: { message: "This form isn't taking new requests right now." },
  form_name: { field: "fullName", message: "Enter your name." },
  form_phone: { field: "phone", message: "Enter a phone number, like 0803 123 4567." },
  form_email: { field: "email", message: "Enter an email address, like name@example.com." },
  form_need: { field: "need", message: "Use 1,000 characters or fewer." },
  form_busy: { message: "This business has had a lot of requests in the last hour. Please try again a little later." },
};
