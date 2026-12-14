/**
 * Turns the short error codes raised by the membership database functions
 * (supabase/migrations/*_workspaces.sql) into messages people can act on.
 * Anything unexpected gets a generic message; raw database errors are never shown.
 */
export const GENERIC_WORKSPACE_ERROR = "Something went wrong. Please try again.";

const MESSAGES: Record<string, string> = {
  not_authenticated: "Your session has ended. Please sign in again.",
  not_authorized: "You don't have permission to do that in this workspace.",
  workspace_limit: "You can own up to 10 workspaces.",
  invalid_timezone: "Choose a time zone from the list.",
  invalid_role: "Choose a valid role.",
  invalid_email: "Enter a valid email address, like name@example.com.",
  already_member: "That person is already a member of this workspace.",
  invitation_limit: "This workspace has too many open invitations. Cancel some before sending more.",
  invitation_invalid: "This invitation has expired, was cancelled or was already used. Ask for a new one.",
  invitation_email_mismatch:
    "This invitation was sent to a different email address. Sign in with that address to accept it.",
  last_owner: "A workspace needs at least one owner. Make someone else an owner first.",
  member_not_found: "That person is no longer a member of this workspace.",
};

export function workspaceErrorMessage(error: { message?: string; code?: string } | null | undefined): string {
  if (!error) return GENERIC_WORKSPACE_ERROR;
  return (error.message && MESSAGES[error.message]) || GENERIC_WORKSPACE_ERROR;
}
