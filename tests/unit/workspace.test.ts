import { describe, expect, it } from "vitest";
import { pickActiveMembership, type Membership } from "@/lib/workspace/active";
import { GENERIC_WORKSPACE_ERROR, workspaceErrorMessage } from "@/lib/workspace/errors";
import { canChangeRoles, canInvite, canRemove, canRevokeInvitation, invitableRoles } from "@/lib/workspace/roles";
import {
  changeRoleSchema,
  invitationSchema,
  invitationTokenSchema,
  businessSchema,
  workspaceSchema,
} from "@/lib/validation/workspace";

const ws = (id: string): Membership => ({
  role: "member",
  workspace: { id, name: id, currency: "NGN", timezone: "Africa/Lagos", logo_path: null, business_type: "other", stage_names: {} },
});

describe("pickActiveMembership", () => {
  const memberships = [ws("a"), ws("b")];

  it("uses the remembered workspace when the user belongs to it", () => {
    expect(pickActiveMembership(memberships, "b")?.workspace.id).toBe("b");
  });

  it("ignores a remembered workspace the user does not belong to", () => {
    expect(pickActiveMembership(memberships, "someone-elses")?.workspace.id).toBe("a");
  });

  it("falls back to the first workspace, or none", () => {
    expect(pickActiveMembership(memberships, undefined)?.workspace.id).toBe("a");
    expect(pickActiveMembership([], "a")).toBeNull();
  });
});

describe("workspaceSchema", () => {
  it("accepts and tidies valid settings", () => {
    const result = workspaceSchema.parse({ name: "  Ada's Studio ", currency: "ngn", timezone: "Africa/Lagos" });
    expect(result).toEqual({ name: "Ada's Studio", currency: "NGN", timezone: "Africa/Lagos" });
  });

  it("rejects a blank name, unknown currency and unknown time zone", () => {
    const result = workspaceSchema.safeParse({ name: "   ", currency: "XYZ1", timezone: "Lagos" });
    expect(result.success).toBe(false);
    const fields = result.error?.issues.map((issue) => issue.path[0]);
    expect(fields).toEqual(expect.arrayContaining(["name", "currency", "timezone"]));
  });

  it("rejects names over 100 characters", () => {
    expect(workspaceSchema.safeParse({ name: "x".repeat(101), currency: "NGN", timezone: "Africa/Lagos" }).success).toBe(false);
  });
});

describe("invitation input", () => {
  it("normalises the email and only allows admin or member", () => {
    expect(invitationSchema.parse({ email: " Ada@Example.COM ", role: "admin" })).toEqual({
      email: "ada@example.com",
      role: "admin",
    });
    expect(invitationSchema.safeParse({ email: "ada@example.com", role: "owner" }).success).toBe(false);
  });

  it("only accepts well-formed tokens", () => {
    expect(invitationTokenSchema.safeParse("a".repeat(64)).success).toBe(true);
    expect(invitationTokenSchema.safeParse("A".repeat(64)).success).toBe(false);
    expect(invitationTokenSchema.safeParse("../../etc").success).toBe(false);
  });

  it("requires a real user id and role when changing roles", () => {
    expect(changeRoleSchema.safeParse({ userId: "not-a-uuid", role: "admin" }).success).toBe(false);
    expect(
      changeRoleSchema.safeParse({ userId: "5f0c2a64-3b1e-4f7a-9c1d-2e8b7a6c5d4e", role: "admin" }).success,
    ).toBe(true);
  });
});

describe("role rules (for showing buttons; the database enforces them)", () => {
  it("lets owners and admins invite, with admins limited to members", () => {
    expect(canInvite("owner")).toBe(true);
    expect(canInvite("member")).toBe(false);
    expect(invitableRoles("owner")).toEqual(["member", "admin"]);
    expect(invitableRoles("admin")).toEqual(["member"]);
    expect(invitableRoles("member")).toEqual([]);
  });

  it("lets only owners change roles", () => {
    expect(canChangeRoles("owner")).toBe(true);
    expect(canChangeRoles("admin")).toBe(false);
  });

  it("limits who admins can remove or uninvite", () => {
    expect(canRemove("admin", "member")).toBe(true);
    expect(canRemove("admin", "admin")).toBe(false);
    expect(canRemove("member", "member")).toBe(false);
    expect(canRevokeInvitation("admin", "admin")).toBe(false);
    expect(canRevokeInvitation("owner", "admin")).toBe(true);
  });
});

describe("workspaceErrorMessage", () => {
  it("explains known database error codes", () => {
    expect(workspaceErrorMessage({ message: "last_owner" })).toMatch(/at least one owner/);
    expect(workspaceErrorMessage({ message: "invitation_email_mismatch" })).toMatch(/different email/);
  });

  it("never shows raw database errors", () => {
    expect(workspaceErrorMessage({ message: 'duplicate key value violates unique constraint "x"' })).toBe(
      GENERIC_WORKSPACE_ERROR,
    );
    expect(workspaceErrorMessage(null)).toBe(GENERIC_WORKSPACE_ERROR);
  });
});

describe("businessSchema", () => {
  const base = { name: "Tolu Studio", currency: "NGN", timezone: "Africa/Lagos" };

  it("stores empty contact details as nothing", () => {
    expect(businessSchema.parse({ ...base, phone: "  ", email: "", address: "" })).toMatchObject({ phone: null, email: null, address: null });
  });

  it("keeps trimmed contact details", () => {
    expect(businessSchema.parse({ ...base, phone: " 0803 123 4567 ", email: "hello@tolu.ng", address: "12 Allen Avenue" })).toMatchObject({
      phone: "0803 123 4567",
      email: "hello@tolu.ng",
    });
  });

  it("refuses an email that isn't one", () => {
    const result = businessSchema.safeParse({ ...base, phone: "", email: "tolu at gmail", address: "" });
    expect(result.success).toBe(false);
  });

  it("refuses a very long address", () => {
    expect(businessSchema.safeParse({ ...base, phone: "", email: "", address: "x".repeat(301) }).success).toBe(false);
  });
});
