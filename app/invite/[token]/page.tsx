import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { AuthHeading } from "@/components/auth/auth-heading";
import { OutsidePage } from "@/components/look/outside-page";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { AcceptInvitationForm } from "@/components/workspace/accept-invitation-form";
import { getCurrentUser } from "@/lib/auth/user";
import { createClient } from "@/lib/supabase/server";
import { invitationTokenSchema, ROLES } from "@/lib/validation/workspace";
import { ROLE_LABELS } from "@/lib/workspace/roles";

export const metadata: Metadata = { title: "Invitation", robots: { index: false } };

const invitationRow = z.object({
  workspace_name: z.string(),
  role: z.enum(ROLES),
  email: z.string(),
  invited_by_name: z.string(),
  status: z.enum(["pending", "expired", "accepted"]),
});

export default function InvitePage({ params }: PageProps<"/invite/[token]">) {
  return (
    <OutsidePage>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <InviteContent params={params} />
      </Suspense>
    </OutsidePage>
  );
}

async function InviteContent({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const user = await getCurrentUser();
  const invitePath = `/invite/${encodeURIComponent(token)}`;

  if (!user) {
    return (
      <div>
        <AuthHeading
          title="You've been invited"
          subtitle="Someone wants you on their team in LeadMinder. Sign in, or create an account, with the email address the invitation was sent to."
        />
        <div className="flex flex-col gap-3">
          <Link
            href={`/login?next=${encodeURIComponent(invitePath)}`}
            className="pill pill-main pill-big"
          >
            Sign in to accept
          </Link>
          <Link
            href="/register"
            className="pill pill-big"
          >
            Create an account
          </Link>
          <p className="look-body text-ink-2">
            After confirming your email, you&apos;ll be able to come back to this invitation.
          </p>
        </div>
      </div>
    );
  }

  const parsedToken = invitationTokenSchema.safeParse(token);
  const validToken = parsedToken.success ? parsedToken.data : null;
  let invitation: z.infer<typeof invitationRow> | undefined;
  if (validToken) {
    const supabase = await createClient();
    const { data, error } = await supabase.rpc("get_invitation", { invitation_token: validToken });
    if (error) throw new Error("Could not load the invitation");
    invitation = z.array(invitationRow).parse(data ?? [])[0];
  }

  if (!validToken || !invitation || invitation.status !== "pending") {
    const reason = !invitation
      ? "This invitation link isn't valid. Check you copied the whole link."
      : invitation.status === "expired"
        ? "This invitation has expired. Ask the person who invited you for a new link."
        : "This invitation has already been used.";
    return (
      <div className="flex flex-col items-start gap-5">
        <AuthHeading title="Invitation unavailable" />
        <FormAlert tone="error">{reason}</FormAlert>
        <Link href="/today" className="pill">
          Go to LeadMinder
        </Link>
      </div>
    );
  }

  const inviter = invitation.invited_by_name || "A teammate";
  const emailMatches = invitation.email === user.email.toLowerCase();

  return (
    <div className="space-y-6">
      <AuthHeading
        title={`Join ${invitation.workspace_name}`}
        subtitle={`${inviter} invited you to join as ${invitation.role === "admin" ? "an" : "a"} ${ROLE_LABELS[invitation.role].toLowerCase()}.`}
      />
      {emailMatches ? (
        <AcceptInvitationForm token={validToken} workspaceName={invitation.workspace_name} />
      ) : (
        <div className="space-y-4">
          <FormAlert tone="error">
            This invitation was sent to {invitation.email}, but you&apos;re signed in as {user.email}. Sign out and
            sign in with the invited address to accept it.
          </FormAlert>
          <form action="/auth/signout" method="post">
            <button
              type="submit"
              className="pill pill-big w-full"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
