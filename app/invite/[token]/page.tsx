import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { z } from "zod";
import { Brand } from "@/components/brand";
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
    <main className="flex min-h-screen items-center justify-center bg-page px-6 py-12 text-ink">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Brand />
        </div>
        <Suspense fallback={<FormSkeleton fields={1} />}>
          <InviteContent params={params} />
        </Suspense>
      </div>
    </main>
  );
}

async function InviteContent({ params }: Pick<PageProps<"/invite/[token]">, "params">) {
  const { token } = await params;
  const user = await getCurrentUser();
  const invitePath = `/invite/${encodeURIComponent(token)}`;

  if (!user) {
    return (
      <div className="space-y-6 text-center">
        <h1 className="text-3xl font-semibold">You&apos;ve been invited</h1>
        <p className="text-muted">
          Someone has invited you to join their team on LeadMinder. Sign in, or create an account, with the email
          address the invitation was sent to.
        </p>
        <div className="space-y-3">
          <Link
            href={`/login?next=${encodeURIComponent(invitePath)}`}
            className="block rounded-lg bg-primary px-4 py-3 font-semibold text-primary-ink hover:bg-primary-hover"
          >
            Sign in to accept
          </Link>
          <Link
            href="/register"
            className="block rounded-lg border border-line-strong px-4 py-3 font-semibold text-ink hover:bg-sunken"
          >
            Create an account
          </Link>
          <p className="text-sm text-faint">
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
    const { data } = await supabase.rpc("get_invitation", { invitation_token: validToken });
    invitation = z.array(invitationRow).parse(data ?? [])[0];
  }

  if (!validToken || !invitation || invitation.status !== "pending") {
    const reason = !invitation
      ? "This invitation link isn't valid. Check you copied the whole link."
      : invitation.status === "expired"
        ? "This invitation has expired. Ask the person who invited you for a new link."
        : "This invitation has already been used.";
    return (
      <div className="space-y-6 text-center">
        <h1 className="text-3xl font-semibold">Invitation unavailable</h1>
        <FormAlert tone="error">{reason}</FormAlert>
        <Link href="/today" className="font-medium text-accent hover:text-accent">
          Go to LeadMinder
        </Link>
      </div>
    );
  }

  const inviter = invitation.invited_by_name || "A teammate";
  const emailMatches = invitation.email === user.email.toLowerCase();

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="text-3xl font-semibold">Join {invitation.workspace_name}</h1>
        <p className="text-muted">
          {inviter} invited you to join as {invitation.role === "admin" ? "an" : "a"}{" "}
          {ROLE_LABELS[invitation.role].toLowerCase()}.
        </p>
      </div>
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
              className="w-full rounded-lg border border-line-strong px-4 py-3 font-semibold text-ink hover:bg-sunken"
            >
              Sign out
            </button>
          </form>
        </div>
      )}
    </div>
  );
}
