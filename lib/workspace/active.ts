import type { Role } from "@/lib/validation/workspace";

export const ACTIVE_WORKSPACE_COOKIE = "lm_workspace";
export const PENDING_INVITE_COOKIE = "lm_invite";

export type WorkspaceSummary = {
  id: string;
  name: string;
  currency: string;
  timezone: string;
  /** Where the logo is in the private "logos" bucket, if there is one. */
  logo_path: string | null;
  /** What kind of business (lib/business/types.ts) and its own deal stage names. */
  business_type: string;
  stage_names: Record<string, unknown>;
};

export type Membership = { role: Role; workspace: WorkspaceSummary };

/**
 * Chooses the workspace to show. The cookie is only a preference: it is used
 * only if it names a workspace the user really belongs to (memberships come
 * from the database), otherwise the first workspace is used.
 */
export function pickActiveMembership(memberships: Membership[], preferredId: string | undefined) {
  return memberships.find((m) => m.workspace.id === preferredId) ?? memberships[0] ?? null;
}
