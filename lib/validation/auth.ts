import { z } from "zod";

/** Supabase (bcrypt) ignores password bytes beyond 72, so longer passwords are rejected. */
export const PASSWORD_MIN_LENGTH = 10;
/** Shown under every new-password field; Supabase's own rule must match (docs/launch.md). */
export const PASSWORD_HINT = `At least ${PASSWORD_MIN_LENGTH} characters, with a letter and a number.`;
export const PASSWORD_MAX_LENGTH = 72;

/** A trimmed, lower-cased email address. */
export const emailSchema = z
  .string({ error: "Enter your email address." })
  .trim()
  .toLowerCase()
  .min(1, "Enter your email address.")
  .max(254, "That email address is too long.")
  .pipe(z.email("Enter a valid email address, like name@example.com."));
const email = emailSchema;

const newPassword = z
  .string({ error: "Enter a password." })
  .min(PASSWORD_MIN_LENGTH, `Use at least ${PASSWORD_MIN_LENGTH} characters.`)
  .max(PASSWORD_MAX_LENGTH, `Use no more than ${PASSWORD_MAX_LENGTH} characters.`)
  .regex(/[A-Za-z]/, "Add at least one letter.")
  .regex(/[0-9]/, "Add at least one number.");

const fullName = z
  .string({ error: "Enter your full name." })
  .trim()
  .min(1, "Enter your full name.")
  .max(100, "Use no more than 100 characters.");

const confirmPassword = z.string({ error: "Repeat your password." });

function passwordsMatch(data: { password: string; confirmPassword: string }) {
  return data.password === data.confirmPassword;
}

const mismatch = { message: "The passwords don't match.", path: ["confirmPassword"] };

/** The sign-up box: agreeing to the Terms and Privacy Policy, and being an adult. */
const agree = z.literal("on", { error: "Tick the box to agree to the Terms and Privacy Policy. You must be 18 or older." });

export const signUpSchema = z
  .object({ fullName, email, password: newPassword, confirmPassword, agree })
  // Compare the passwords whenever both were typed, even if other fields (or the box) need fixing, so every message shows at once.
  .refine(passwordsMatch, {
    ...mismatch,
    when: ({ value }) => {
      const typed = value as { password?: unknown; confirmPassword?: unknown };
      return typeof typed.password === "string" && typeof typed.confirmPassword === "string";
    },
  });

export const signInSchema = z.object({
  email,
  // Existing passwords are checked by Supabase, so only require something here.
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password."),
});

export const emailOnlySchema = z.object({ email });

/** How long an emailed code works. Keep in step with otp_expiry in supabase/config.jsonc and the hosted project. */
export const CODE_MINUTES = 5;
export const CODE_LENGTH = 6;

/** The 6-digit code from a sign-up or password reset email. Spaces and dashes from pasting are ignored. */
const code = z
  .string({ error: "Enter the 6-digit code from the email." })
  .transform((value) => value.replace(/[\s-]/g, ""))
  .pipe(z.string().regex(/^\d{6}$/, "Enter the 6-digit code from the email."));

export const verifyCodeSchema = z.object({ email, code });

/** Resetting a forgotten password: the emailed code and the new password twice. */
export const resetWithCodeSchema = z
  .object({ email, code, password: newPassword, confirmPassword })
  .refine(passwordsMatch, {
    ...mismatch,
    when: ({ value }) => {
      const typed = value as { password?: unknown; confirmPassword?: unknown };
      return typeof typed.password === "string" && typeof typed.confirmPassword === "string";
    },
  });

export const newPasswordSchema = z
  .object({ password: newPassword, confirmPassword })
  .refine(passwordsMatch, mismatch);

/** Changing a password while signed in. Resetting a forgotten one uses newPasswordSchema. */
export const changePasswordSchema = z
  .object({
    currentPassword: z.string({ error: "Enter your current password." }).min(1, "Enter your current password."),
    password: newPassword,
    confirmPassword,
  })
  .refine(passwordsMatch, mismatch);

export const profileSchema = z.object({ fullName });

export type FieldErrors = Partial<Record<string, string>>;

/** Returns the first error message for each field, ready to show next to its input. */
export function toFieldErrors(error: z.ZodError): FieldErrors {
  const errors: FieldErrors = {};
  for (const issue of error.issues) {
    const field = String(issue.path[0] ?? "form");
    errors[field] ??= issue.message;
  }
  return errors;
}

/** Reads named text fields from FormData; missing fields become undefined. */
export function readFields<K extends string>(formData: FormData, names: readonly K[]) {
  const values = {} as Record<K, string | undefined>;
  for (const name of names) {
    const value = formData.get(name);
    values[name] = typeof value === "string" ? value : undefined;
  }
  return values;
}
