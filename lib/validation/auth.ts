import { z } from "zod";

/** Supabase (bcrypt) ignores password bytes beyond 72, so longer passwords are rejected. */
export const PASSWORD_MIN_LENGTH = 8;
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
  .max(PASSWORD_MAX_LENGTH, `Use no more than ${PASSWORD_MAX_LENGTH} characters.`);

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

export const signUpSchema = z
  .object({ fullName, email, password: newPassword, confirmPassword })
  .refine(passwordsMatch, mismatch);

export const signInSchema = z.object({
  email,
  // Existing passwords are checked by Supabase, so only require something here.
  password: z.string({ error: "Enter your password." }).min(1, "Enter your password."),
});

export const emailOnlySchema = z.object({ email });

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
