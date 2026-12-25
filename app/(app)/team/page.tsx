import type { Metadata } from "next";
import { TIPS } from "@/lib/help/tips";
import { Suspense } from "react";
import { z } from "zod";
import { Page } from "@/components/look/page";
import { PersonAvatar } from "@/components/look/person";
import { Section } from "@/components/look/section";
import { ActionButton } from "@/components/ui/action-button";
import { ListSkeleton } from "@/components/ui/skeleton";
import { PlanNotice } from "@/components/plans/plan-notice";
import { InviteForm } from "@/components/workspace/invite-form";
import { getPlan } from "@/lib/plans/queries";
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

const PAGE = { current: "/more", back: { href: "/business", label: "Business" }, title: "Team", tip: TIPS.team };

export default function TeamPage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <ListSkeleton label="Loading your team" avatars />
        </Page>
      }
    >
      <TeamContent />
    </Suspense>
  );
}

async function TeamContent() {
  const { user, membership } = await requireWorkspace("/team");
  const { workspace, role: myRole } = membership;
  const supabase = await createClient();

  const membersResult = await supabase.rpc("workspace_member_list", { target_workspace_id: workspace.id });
  if (membersResult.error) throw new Error("Could not load the team");
  const members = z.array(memberRow).parse(membersResult.data ?? []);

  const [invitations, plan] = await Promise.all([canInvite(myRole) ? loadOpenInvitations(workspace.id) : [], getPlan(workspace.id)]);
  const full = plan.people >= plan.member_limit;
  const formatDate = new Intl.DateTimeFormat("en-GB", { dateStyle: "medium", timeZone: workspace.timezone });

  return (
    <Page {...PAGE} business={workspace.name}>
      <p className="look-body text-ink-2">
        People in <span className="font-extrabold text-ink">{workspace.name}</span>. You are {article(myRole)}{" "}
        {ROLE_LABELS[myRole].toLowerCase()}.
      </p>
      {members.length > 1 && (
        <div aria-hidden="true" className="face-row">
          {members.slice(0, 8).map((member) => (
            <span key={member.user_id}>
              <PersonAvatar id={member.user_id} name={member.full_name || member.email} />
            </span>
          ))}
        </div>
      )}

      <Section id="members" title={`Members (${members.length})`}>
        <ul className="flex flex-col gap-5 pt-1">
          {members.map((member) => {
            const isMe = member.user_id === user.id;
            const name = member.full_name || member.email;
            return (
              <li key={member.user_id} className="flex gap-3">
                <PersonAvatar id={member.user_id} name={name} />
                <div className="min-w-0 flex-1">
                  <p className="look-name">
                    {name}
                    {isMe && <span className="text-ink-2"> (you)</span>}
                  </p>
                  <p className="look-body text-ink-2 wrap-anywhere">{member.email}</p>
                  <div className="flex flex-wrap items-start gap-x-3 gap-y-2 pt-2">
                    {canChangeRoles(myRole) ? (
                      <RoleForm userId={member.user_id} role={member.role} memberName={name} />
                    ) : (
                      <span className="label">
                        {ROLE_LABELS[member.role]}
                      </span>
                    )}
                    {isMe ? (
                      <ActionButton
                        action={removeMember}
                        fields={{ userId: member.user_id }}
                        pendingLabel="Leaving…"
                        confirm={{ title: `Leave ${workspace.name}?`, text: "You'll lose access to its clients and deals until someone invites you again.", keepLabel: "Stay" }}
                        tone="quiet"
                      >
                        Leave
                      </ActionButton>
                    ) : (
                      canRemove(myRole, member.role) && (
                        <ActionButton
                          action={removeMember}
                          fields={{ userId: member.user_id }}
                          pendingLabel="Removing…"
                          confirm={{ title: `Remove ${name}?`, text: `They'll lose access to ${workspace.name} straight away.` }}
                          tone="quiet"
                        >
                          Remove
                        </ActionButton>
                      )
                    )}
                  </div>
                </div>
              </li>
            );
          })}
        </ul>
      </Section>

      {canInvite(myRole) && (
        <Section id="invite" title="Invite someone">
          {full ? (
            <PlanNotice>
              {plan.tier === "max"
                ? `Your team is full: Max has room for ${plan.member_limit} people, counting open invitations.`
                : plan.tier === "pro"
                  ? `Your team is full: Pro has room for ${plan.member_limit} people, counting open invitations. Max has room for 10.`
                  : "The free plan is for one person. Pro lets 3 people work together, and Max 10."}
            </PlanNotice>
          ) : (
            <>
              <p className="look-body mb-4 text-ink-2">We&apos;ll create a private link for you to send them. It only works for the email address you enter.</p>
              <InviteForm roles={invitableRoles(myRole)} />
            </>
          )}
        </Section>
      )}

      {canInvite(myRole) && invitations.length > 0 && (
        <Section id="pending" title="Open invitations">
          <ul className="flex flex-col gap-6 pt-1">
            {invitations.map((invitation) => {
              const { expired } = invitation;
              return (
                <li key={invitation.id} className="flex flex-wrap items-center justify-between gap-3">
                  <div className="min-w-0">
                    <p className="look-name">{invitation.email}</p>
                    <p className="look-body num text-ink-2">
                      {ROLE_LABELS[invitation.role]} ·{" "}
                      {expired ? (
                        <span className="font-bold text-clay-900">Expired</span>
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
                      confirm={{ title: "Cancel this invitation?", text: `The link for ${invitation.email} will stop working.` }}
                    >
                      Cancel invitation
                    </ActionButton>
                  )}
                </li>
              );
            })}
          </ul>
        </Section>
      )}
    </Page>
  );
}

/** Invitations not yet accepted (owners and admins only, enforced by the database). */
async function loadOpenInvitations(workspaceId: string) {
  const supabase = await createClient();
  const { data, error } = await supabase
    .from("workspace_invitations")
    .select("id, email, role, expires_at")
    .eq("workspace_id", workspaceId)
    .is("accepted_at", null)
    .order("created_at", { ascending: false });
  if (error) throw new Error("Could not load invitations");
  const now = Date.now();
  return z
    .array(invitationRow)
    .parse(data ?? [])
    .map((row) => ({ ...row, expired: Date.parse(row.expires_at) <= now }));
}

function article(role: string) {
  return role === "owner" || role === "admin" ? "an" : "a";
}
