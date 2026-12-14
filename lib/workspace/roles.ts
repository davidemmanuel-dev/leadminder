import type { Role } from "@/lib/validation/workspace";

/**
 * What each role may do, used only to decide which buttons to show.
 * The database functions enforce the same rules; these never grant access.
 */
export const ROLE_LABELS: Record<Role, string> = { owner: "Owner", admin: "Admin", member: "Member" };

export function canInvite(role: Role) {
  return role === "owner" || role === "admin";
}

/** Roles this person may invite others as. */
export function invitableRoles(role: Role): Role[] {
  if (role === "owner") return ["member", "admin"];
  if (role === "admin") return ["member"];
  return [];
}

export function canChangeRoles(role: Role) {
  return role === "owner";
}

export function canRemove(actor: Role, target: Role) {
  return actor === "owner" || (actor === "admin" && target === "member");
}

export function canRevokeInvitation(actor: Role, invitedAs: Role) {
  return actor === "owner" || (actor === "admin" && invitedAs === "member");
}
