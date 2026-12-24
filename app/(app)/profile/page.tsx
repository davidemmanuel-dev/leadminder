import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { ProfileForm } from "@/components/auth/profile-form";
import { Page } from "@/components/look/page";
import { PersonAvatar } from "@/components/look/person";
import { Section } from "@/components/look/section";
import { Fold } from "@/components/ui/fold";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { ConfirmDelete } from "@/components/workspace/confirm-delete";
import { deleteAccount } from "@/lib/workspace/data-actions";
import { requireWorkspace } from "@/lib/workspace/current";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Profile" };

const PAGE = { current: "/more", back: { href: "/more", label: "More" }, title: "Your profile" };

export default function ProfilePage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <div className="pt-4">
            <FormSkeleton fields={3} />
          </div>
        </Page>
      }
    >
      <Profile />
    </Suspense>
  );
}

async function Profile() {
  const { user, membership } = await requireWorkspace("/profile");
  return (
    <Page {...PAGE} business={membership.workspace.name}>
      <div className="flex items-center gap-3.5 pt-1 pb-6">
        <PersonAvatar id={user.id} name={user.fullName || user.email} size="large" />
        <div className="min-w-0">
          <p className="look-title wrap-anywhere">{user.fullName || "No name yet"}</p>
          <p className="look-body text-ink-2 wrap-anywhere">{user.email}</p>
        </div>
      </div>
      <ProfileForm fullName={user.fullName} />
      <Section id="password" title="Change password">
        <NewPasswordForm action={changePassword} submitLabel="Change password" askCurrent />
      </Section>
      <div className="pt-8 pb-4">
        <Fold label="Delete my account">
          <div className="rounded-card border-[1.5px] border-clay-300 p-4">
            <p className="look-body pb-1">This deletes your login and your name. You can&apos;t get it back.</p>
            <p className="look-body pb-4 text-ink-2">
              Businesses where you are the only person are deleted too. In shared businesses, your clients, deals and follow-ups stay with your team.
              If you are the only owner of a shared business, make someone else an owner first.
            </p>
            <ConfirmDelete action={deleteAccount} name="confirmEmail" expected={user.email} label={`Type ${user.email} to confirm`} button="Delete my account" anyCase />
          </div>
        </Fold>
      </div>
    </Page>
  );
}
