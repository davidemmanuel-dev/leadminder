type AuthErrorLike = { code?: string | null; status?: number | null } | null | undefined;

export const GENERIC_AUTH_ERROR = "Something went wrong on our side. Please try again in a moment.";

const MESSAGES: Record<string, string> = {
  invalid_credentials: "That email and password don't match. Check them and try again.",
  email_not_confirmed:
    "Please confirm your email address first. Check your inbox for the link we sent you.",
  weak_password:
    "That password is too easy to guess. Try a longer one, mixing words, numbers or symbols.",
  same_password: "Your new password must be different from your current one.",
  over_email_send_rate_limit:
    "We've sent several emails recently. Please wait a few minutes before trying again.",
  over_request_rate_limit: "Too many attempts. Please wait a few minutes and try again.",
  email_address_invalid: "We can't send email to that address. Please use a different one.",
  signup_disabled: "New sign-ups are currently closed.",
  otp_expired: "That link has expired or was already used. Please request a new one.",
  session_not_found: "Your session has ended. Please sign in again.",
  user_not_found: "Your session has ended. Please sign in again.",
};

/**
 * Turns a Supabase Auth error into a message that is safe and helpful to show.
 * Raw error text is never shown, because it can be technical or reveal details.
 */
export function authErrorMessage(error: AuthErrorLike): string {
  if (!error) return GENERIC_AUTH_ERROR;
  if (error.code && MESSAGES[error.code]) return MESSAGES[error.code];
  if (error.status === 429) return MESSAGES.over_request_rate_limit;
  return GENERIC_AUTH_ERROR;
}
