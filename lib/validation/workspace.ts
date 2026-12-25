import { BUSINESS_TYPES, RENAMABLE_STAGES, STAGE_NAME_MAX } from "@/lib/business/types";
import { z } from "zod";
import { emailSchema } from "@/lib/validation/auth";

export const DEFAULT_CURRENCY = "NGN";
export const DEFAULT_TIMEZONE = "Africa/Lagos";

/** Currencies offered in the menu. Any valid ISO 4217 code is accepted by the server. */
export const CURRENCY_OPTIONS = [
  { code: "NGN", label: "Nigerian naira (NGN)" },
  { code: "GHS", label: "Ghanaian cedi (GHS)" },
  { code: "KES", label: "Kenyan shilling (KES)" },
  { code: "ZAR", label: "South African rand (ZAR)" },
  { code: "USD", label: "US dollar (USD)" },
  { code: "GBP", label: "British pound (GBP)" },
  { code: "EUR", label: "Euro (EUR)" },
  { code: "CAD", label: "Canadian dollar (CAD)" },
] as const;

/** IANA time zone names known to this runtime, such as "Africa/Lagos". */
export function timeZoneOptions(): string[] {
  return Intl.supportedValuesOf("timeZone");
}

function isKnownCurrency(code: string) {
  return (Intl.supportedValuesOf("currency") as string[]).includes(code);
}

function isKnownTimeZone(zone: string) {
  return timeZoneOptions().includes(zone);
}

export const ROLES = ["owner", "admin", "member"] as const;
export type Role = (typeof ROLES)[number];

export const workspaceNameSchema = z
  .string({ error: "Enter your business name." })
  .trim()
  .min(1, "Enter your business name.")
  .max(100, "Use no more than 100 characters.");

export const workspaceSchema = z.object({
  name: workspaceNameSchema,
  currency: z
    .string({ error: "Choose a currency." })
    .trim()
    .toUpperCase()
    .regex(/^[A-Z]{3}$/, "Choose a currency.")
    .refine(isKnownCurrency, "Choose a currency."),
  timezone: z
    .string({ error: "Choose a time zone." })
    .trim()
    .refine(isKnownTimeZone, "Choose a time zone from the list."),
});

/** Making a business: its settings plus what kind of business it is (lib/business/types.ts). */
export const newWorkspaceSchema = workspaceSchema.extend({
  businessType: z.enum(BUSINESS_TYPES, { error: "Choose the kind of business." }).default("other"),
});

export const invitationSchema = z.object({
  email: emailSchema,
  role: z.enum(["admin", "member"], { error: "Choose a role." }),
});

export const idSchema = z.uuid({ error: "Something went wrong. Please refresh and try again." });

export const changeRoleSchema = z.object({
  userId: idSchema,
  role: z.enum(ROLES, { error: "Choose a role." }),
});

/** Invitation tokens are 64 lower-case hex characters. */
export const invitationTokenSchema = z.string().regex(/^[0-9a-f]{64}$/);

/** Empty means "not given": stored as null. */
const optionalText = (max: number, tooLong: string) =>
  z
    .string()
    .trim()
    .max(max, tooLong)
    .transform((value) => value || null);

/** Everything on the Business page except the logo. */
export const businessSchema = workspaceSchema.extend({
  phone: optionalText(40, "Use no more than 40 characters."),
  email: z
    .string()
    .trim()
    .transform((value) => value || null)
    .pipe(z.email("Enter an email like hello@yourbusiness.com.").max(254, "Use no more than 254 characters.").nullable()),
  address: optionalText(300, "Use no more than 300 characters."),
});

export const LOGO_TYPES = { "image/png": "png", "image/jpeg": "jpg", "image/webp": "webp" } as const;
export const LOGO_MAX_BYTES = 1024 * 1024;

/** True if the file starts the way a real PNG, JPEG or WebP picture does. */
export function looksLike(head: Uint8Array, ext: string) {
  const starts = (...bytes: number[]) => bytes.every((b, i) => head[i] === b);
  if (ext === "png") return starts(0x89, 0x50, 0x4e, 0x47, 0x0d, 0x0a, 0x1a, 0x0a);
  if (ext === "jpg") return starts(0xff, 0xd8, 0xff);
  if (ext === "webp") return starts(0x52, 0x49, 0x46, 0x46) && head[8] === 0x57 && head[9] === 0x45 && head[10] === 0x42 && head[11] === 0x50;
  return false;
}

/** The kind of business and its own names for the five open stages. A blank name means LeadMinder's. */
const stageName = z
  .string()
  .trim()
  .max(STAGE_NAME_MAX, `Use no more than ${STAGE_NAME_MAX} characters.`)
  .optional()
  .transform((value) => value || undefined);

export const businessWordsSchema = z
  .object({
    businessType: z.enum(BUSINESS_TYPES, { error: "Choose the kind of business." }),
    ...Object.fromEntries(RENAMABLE_STAGES.map((stage) => [stage, stageName])) as Record<(typeof RENAMABLE_STAGES)[number], typeof stageName>,
  })
  .superRefine((data, ctx) => {
    // Two stages with the same name would be confusing on the board.
    const seen = new Map<string, string>();
    for (const stage of RENAMABLE_STAGES) {
      const name = data[stage]?.toLowerCase();
      if (!name) continue;
      if (seen.has(name) || name === "won" || name === "lost") {
        ctx.addIssue({ code: "custom", path: [stage], message: "Each stage needs its own name." });
      }
      seen.set(name, stage);
    }
  });
