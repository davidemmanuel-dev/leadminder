import type { Metadata } from "next";
import { Suspense } from "react";
import { AvatarGroup } from "@/components/motion/avatar-group";
import { z } from "zod";
import { ActionButton } from "@/components/ui/action-button";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { InviteForm } from "@/components/workspace/invite-form";
import { RoleForm } from "@/components/workspace/role-form";
import { createClient } from "@/lib/supabase/server";
import { ROLES } from "@/lib/validation/workspace";
import { requireWorkspace } from "@/lib/workspace/current";
import {
  canChangeRoles,
  canInvite,
  canRemove,
  canRevokeInvitation,
  invitableRoles,
  ROLE_LABELS,
} from "@/lib/workspace/roles";
import { removeMember, revokeInvitation } from "./actions";

export const metadata: Metadata = { title: "Team" };

const memberRow = z.object({
  user_id: z.string(),
  full_name: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
});

const invitationRow = z.object({
  id: z.string(),
  email: z.string(),
  role: z.enum(ROLES),
  expires_at: z.string(),
});

export default function TeamPage() {
  return (
    <div className="max-w-3xl space-y-10">
      <h1 className="lm-line text-3xl font-semibold tracking-tight">Team</h1>
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <TeamContent />
      </Suspense>
    </div>
  );
}

async function TeamContent() {
  const { user, membership } = await requireWorkspace("/team");
  const { workspace, role: myRole } = membership;
  const supabase = await createClient();

  const membersResult = await supabase.rpc("workspace_member_list", { target_workspace_id: workspace.id });
  const members = z.array(memberRow).parse(membersResult.data ?? []);

  const invitations = canInvite(myRole) ? await loadOpenInvitations(workspace.id) : [];
  const formatDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: workspace.timezone });

  return (
    <>
      <div className="lm-line-2 -mt-6 flex flex-wrap items-center justify-between gap-4">
        <p className="text-muted">
          People in <span className="text-ink">{workspace.name}</span>. You are {article(myRole)}{" "}
          {ROLE_LABELS[myRole].toLowerCase()}.
        </p>
        <AvatarGroup names={members.map((m) => m.full_name || m.email)} />
      </div>

      <section aria-labelledby="members-heading" className="space-y-4">
        <h2 id="members-heading" className="text-lg font-semibold">
          Members ({members.length})
        </h2>
        <ul className="divide-y divide-line rounded-xl border border-line bg-surface">
          {members.map((member) => {
            const isMe = member.user_id === user.id;
            const name = member.full_name || member.email;
            return (
              <li key={member.user_id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                <div className="min-w-0">
                  <p className="truncate font-medium">
                    {name}
                    {isMe && <span className="text-muted"> (you)</span>}
                  </p>
                  <p className="truncate text-sm text-muted">{member.email}</p>
                </div>
                <div className="flex flex-wrap items-start gap-3 sm:justify-end">
                  {canChangeRoles(myRole) ? (
                    <RoleForm userId={member.user_id} role={member.role} memberName={name} />
                  ) : (
                    <span className="rounded-full border border-line-strong px-3 py-1 text-sm text-ink-soft">
                      {ROLE_LABELS[member.role]}
                    </span>
                  )}
                  {isMe ? (
                    <ActionButton
                      action={removeMember}
                      fields={{ userId: member.user_id }}
                      pendingLabel="Leaving…"
                      confirmMessage={`Leave ${workspace.name}? You'll lose access to its data until someone invites you again.`}
                      tone="danger"
                    >
                      Leave
                    </ActionButton>
                  ) : (
                    canRemove(myRole, member.role) && (
                      <ActionButton
                        action={removeMember}
                        fields={{ userId: member.user_id }}
                        pendingLabel="Removing…"
                        confirmMessage={`Remove ${name} from ${workspace.name}? They'll lose access immediately.`}
                        tone="danger"
                      >
                        Remove
                      </ActionButton>
                    )
                  )}
                </div>
              </li>
            );
          })}
        </ul>
      </section>

      {canInvite(myRole) && (
        <section aria-labelledby="invite-heading" className="space-y-4">
          <div>
            <h2 id="invite-heading" className="text-lg font-semibold">
              Invite someone
            </h2>
            <p className="mt-1 text-sm text-muted">
              We&apos;ll create a private link for you to send them. It only works for the email address you enter.
            </p>
          </div>
          <InviteForm roles={invitableRoles(myRole)} />
        </section>
      )}

      {canInvite(myRole) && invitations.length > 0 && (
        <section aria-labelledby="pending-heading" className="space-y-4">
          <h2 id="pending-heading" className="text-lg font-semibold">
            Open invitations
          </h2>
          <ul className="divide-y divide-line rounded-xl border border-line">
            {invitations.map((invitation) => {
              const { expired } = invitation;
              return (
                <li key={invitation.id} className="flex flex-col gap-3 p-4 sm:flex-row sm:items-center sm:justify-between">
                  <div className="min-w-0">
                    <p className="truncate font-medium">{invitation.email}</p>
                    <p className="text-sm text-muted">
                      {ROLE_LABELS[invitation.role]} ·{" "}
                      {expired ? (
                        <span className="text-warn">Expired</span>
                      ) : (
                        <>Expires {formatDate.format(new Date(invitation.expires_at))}</>
                      )}
                    </p>
                  </div>
                  {canRevokeInvitation(myRole, invitation.role) && (
                    <ActionButton
                      action={revokeInvitation}
                      fields={{ invitationId: invitation.id }}
                      pendingLabel="Cancelling…"
                      confirmMessage={`Cancel the invitation for ${invitation.email}? Their link will stop working.`}
                    >
                      Cancel invitation
                    </ActionButton>
                  )}
                </li>
              );
            })}
          </ul>
        </section>
      )}
    </>
  );
}

/** Invitations not yet accepted (owners and admins only, enforced by the database). */
async function loadOpenInvitations(workspaceId: string) {
  const supabase = await createClient();
  const { data } = await supabase
    .from("workspace_invitations")
    .select("id, email, role, expires_at")
    .eq("workspace_id", workspaceId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  const now = Date.now();
  return z
    .array(invitationRow)
    .parse(data ?? [])
    .map((row) => ({ ...row, expired: Date.parse(row.expires_at) <= now }));
}

function article(role: string) {
  return role === "owner" || role === "admin" ? "an" : "a";
}
