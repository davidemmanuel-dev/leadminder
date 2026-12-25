import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import { cookies } from "next/headers";
import Link from "next/link";
import { Suspense } from "react";
import { DraftOwner } from "@/components/drafts";
import { AuthHeading } from "@/components/auth/auth-heading";
import { OutsidePage } from "@/components/look/outside-page";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { CreateWorkspaceForm } from "@/components/workspace/create-workspace-form";
import { requireUser } from "@/lib/auth/user";
import { invitationTokenSchema, timeZoneOptions } from "@/lib/validation/workspace";
import { PENDING_INVITE_COOKIE } from "@/lib/workspace/active";
import { getMemberships } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Set up your business", ...PRIVATE_PAGE };

export default function OnboardingPage() {
  return (
    <OutsidePage home="/today">
      <Suspense fallback={<FormSkeleton fields={3} />}>
        <OnboardingContent />
      </Suspense>
    </OutsidePage>
  );
}

async function OnboardingContent() {
  const user = await requireUser("/onboarding");
  const memberships = await getMemberships(user.id);
  const pendingInvite = invitationTokenSchema.safeParse((await cookies()).get(PENDING_INVITE_COOKIE)?.value);
  const isFirst = memberships.length === 0;

  return (
    <div className="space-y-6">
      <AuthHeading
        title={isFirst ? "Set up your business" : "Add another business"}
        subtitle="Your clients, deals and follow-ups will live here. You can invite your team afterwards."
      />
      {pendingInvite.success && (
        <FormAlert tone="info">
          You have an invitation to join a team.{" "}
          <Link href={`/invite/${pendingInvite.data}`} className="inline-flex min-h-11 items-center font-extrabold underline">
            View invitation
          </Link>
        </FormAlert>
      )}
      <DraftOwner id={user.id}>
        <CreateWorkspaceForm timeZones={timeZoneOptions()} />
      </DraftOwner>
      <div className="look-body flex items-center justify-between">
        {isFirst ? (
          <span />
        ) : (
          <Link href="/today" className="link flex min-h-11 items-center">
            Back to LeadMinder
          </Link>
        )}
        <form action="/auth/signout" method="post">
          <button type="submit" className="min-h-11 text-ink-2 hover:text-ink">
            Sign out
          </button>
        </form>
      </div>
    </div>
  );
}
