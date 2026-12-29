/** How hard a password is to guess, for the padlock under new-password fields. A guide only: the rules are in lib/validation/auth.ts. */
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";

export const STRENGTH_WORDS = ["", "Weak", "Medium", "Strong", "Very strong"] as const;
export type Strength = 0 | 1 | 2 | 3 | 4;

const COMMON = ["password", "password1", "passw0rd", "123456", "1234567", "12345678", "123456789", "qwerty", "qwerty123", "abc123", "iloveyou", "111111"];

export function passwordStrength(value: string): Strength {
  if (!value) return 0;
  const kinds = [/[a-z]/, /[A-Z]/, /[0-9]/, /[^A-Za-z0-9]/].filter((kind) => kind.test(value)).length;
  if (value.length < PASSWORD_MIN_LENGTH || COMMON.includes(value.toLowerCase())) return 1;
  if (value.length >= 12 && kinds >= 3) return 4;
  if ((value.length >= 8 && kinds >= 3) || (value.length >= 12 && kinds >= 2)) return 3;
  return kinds >= 2 || value.length >= 10 ? 2 : 1;
}
