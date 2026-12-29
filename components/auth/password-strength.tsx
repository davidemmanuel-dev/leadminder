import { passwordStrength, STRENGTH_WORDS } from "@/lib/auth/password-strength";
import { PASSWORD_MIN_LENGTH } from "@/lib/validation/auth";

/**
 * A padlock under a new password: it shakes while weak, closes as the password gets stronger and
 * clicks shut with a tick when very strong. The word beside it says the same for screen readers.
 */
export function PasswordStrength({ value }: { value: string }) {
  const level = passwordStrength(value);
  const word = value && value.length < PASSWORD_MIN_LENGTH ? "Too short" : STRENGTH_WORDS[level];
  return (
    <p className="pw-strength" data-level={level} role="status">
      {level > 0 && (
        <>
          <span className="pw-lock" aria-hidden="true">
            <span className="pw-ring" />
            <svg viewBox="0 0 100 100">
              <path className="pw-shackle" d="M32 50V34a18 18 0 0 1 36 0v16" fill="none" stroke="currentColor" strokeWidth="9" strokeLinecap="round" />
              <rect x="20" y="46" width="60" height="44" rx="12" fill="currentColor" />
              <path className="pw-keyhole" d="M50 61a6 6 0 0 1 3 11v7h-6v-7a6 6 0 0 1 3-11z" />
              <path className="pw-tick" d="M37 68l9 9 18-19" fill="none" strokeWidth="8" strokeLinecap="round" strokeLinejoin="round" />
            </svg>
          </span>
          {word} password
        </>
      )}
    </p>
  );
}
