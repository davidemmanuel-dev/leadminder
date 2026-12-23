import type { Metadata } from "next";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { Brand } from "@/components/brand";
import { DraftOwner } from "@/components/drafts";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { CreateWorkspaceForm } from "@/components/workspace/create-workspace-form";
import { requireUser } from "@/lib/auth/user";
import { invitationTokenSchema, timeZoneOptions } from "@/lib/validation/workspace";
import { PENDING_INVITE_COOKIE } from "@/lib/workspace/active";
import { getMemberships } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Set up your workspace" };

export default function OnboardingPage() {
  return (
    <main className="flex min-h-svh items-center justify-center bg-page px-6 py-12 text-ink">
      <div className="w-full max-w-md space-y-8">
        <div className="text-center">
          <Brand href="/today" />
        </div>
        <Suspense fallback={<FormSkeleton fields={3} />}>
          <OnboardingContent />
        </Suspense>
      </div>
    </main>
  );
}

async function OnboardingContent() {
  const user = await requireUser("/onboarding");
  const memberships = await getMemberships(user.id);
  const pendingInvite = invitationTokenSchema.safeParse((await cookies()).get(PENDING_INVITE_COOKIE)?.value);
  const isFirst = memberships.length === 0;

  return (
    <div className="space-y-6">
      <div className="space-y-2 text-center">
        <h1 className="title">{isFirst ? "Set up your business" : "Create another workspace"}</h1>
        <p className="text-ink-2">
          A workspace holds your clients, deals and follow-ups. You can invite your team once it&apos;s set up.
        </p>
      </div>
      {pendingInvite.success && (
        <FormAlert tone="info">
          You have an invitation to join a team.{" "}
          <Link href={`/invite/${pendingInvite.data}`} className="font-semibold underline">
            View invitation
          </Link>
        </FormAlert>
      )}
      <DraftOwner id={user.id}>
        <CreateWorkspaceForm timeZones={timeZoneOptions()} />
      </DraftOwner>
      <div className="flex items-center justify-between text-sm">
        {isFirst ? (
          <span />
        ) : (
          <Link href="/today" className="font-medium text-accent-500 hover:text-accent-500">
            ← Back to LeadMinder
          </Link>
        )}
        <form action="/auth/signout" method="post">
          <button type="submit" className="text-ink-2 hover:text-ink">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
