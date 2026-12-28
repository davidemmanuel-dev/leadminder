type AuthErrorLike = { code?: string | null; status?: number | null } | null | undefined;

export const GENERIC_AUTH_ERROR = "Something went wrong on our side. Please try again in a moment.";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_confirmed:
    "Please confirm your email address first. Create your account again with the same email and we'll send you a new code.",
  weak_password:
    "That password is too easy to guess. Use at least 10 characters, with a letter and a number.",
  same_password: "Your new password must be different from your current one.",
  over_email_send_rate_limit:
    "We've sent several emails recently. Please wait a few minutes before trying again.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  email_address_invalid: "We can't send email to that address. Please use a different one.",
  captcha_failed: "The security check didn't finish. Wait a moment, then try again.",
  signup_disabled: "New sign-ups are currently closed.",
  otp_expired: "That link has expired or was already used. Please request a new one.",
  session_not_found: "Your session has ended. Please sign in again.",
  user_not_found: "Your session has ended. Please sign in again.",
};

/**
 * Turns a Supabase Auth error into a message that is safe and helpful to show.
 * Raw error text is never shown, because it can be technical or reveal details.
 */
/** A wrong, used or expired code. Supabase answers the same for each, and for unknown emails too. */
export const WRONG_CODE = "That code is wrong or has expired. Check the latest email, or send a new code.";

export function authErrorMessage(error: AuthErrorLike): string {
  if (!error) return GENERIC_AUTH_ERROR;
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.status === 429) return MESSAGES.over_request_rate_limit;
  return GENERIC_AUTH_ERROR;
}
