import "server-only";
import { cookies } from "next/headers";
import { redirect } from "next/navigation";
import { cache } from "react";
import { z } from "zod";
import { requireUser, type CurrentUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { ROLES } from "@/lib/validation/workspace";
import { ACTIVE_WORKSPACE_COOKIE, pickActiveMembership, type Membership } from "./active";

const membershipRow = z.object({
  role: z.enum(ROLES),
  workspace: z.object({
    id: z.string(),
    name: z.string(),
    currency: z.string(),
    timezone: z.string(),
    logo_path: z.string().nullable(),
    business_type: z.string(),
    stage_names: z.record(z.string(), z.unknown()),
  }),
});

/**
 * The signed-in user's workspaces, read through Row Level Security, so only
 * real memberships come back. Cached for the length of one request.
 */
export const getMemberships = cache(async (userId: string): Promise<Membership[]> => {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_members")
    .select("role, workspace:workspaces(id, name, currency, timezone, logo_path, business_type, stage_names)")
    .eq("user_id", userId)
    .order("created_at", { ascending: true });

  if (error) throw new Error("Could not load workspaces");
  return z.array(membershipRow).parse(data);
});

export type WorkspaceContext = {
  user: CurrentUser;
  memberships: Membership[];
  membership: Membership;
};

/**
 * The signed-in user and the workspace they are working in. Sends visitors to
 * /login and users without a workspace to /onboarding.
 */
export async function requireWorkspace(nextPath?: string): Promise<WorkspaceContext> {
  const user = await requireUser(nextPath);
  const memberships = await getMemberships(user.id);
  const preferred = (await cookies()).get(ACTIVE_WORKSPACE_COOKIE)?.value;
  const membership = pickActiveMembership(memberships, preferred);
  if (!membership) redirect("/onboarding");
  return { user, memberships, membership };
}

/** Cookie settings for remembering which workspace is open. */
export const activeWorkspaceCookieOptions = {
  httpOnly: true,
  sameSite: "lax",
  secure: process.env.NODE_ENV === "production",
  path: "/",
  maxAge: 60 * 60 * 24 * 365,
} as const;
