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
