import type { Metadata } from "next";
import { Suspense } from "react";
import { WatchHow } from "@/components/help/watch-how";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { ProfileForm } from "@/components/auth/profile-form";
import { Page } from "@/components/look/page";
import { PersonAvatar } from "@/components/look/person";
import { SettingsPanel } from "@/components/look/settings-list";
import { TextSizeChoice } from "@/components/text-size";
import { ThemeChoice } from "@/components/theme";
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
      <div className="pb-3">
        <WatchHow />
      </div>
      <div className="settings-panel flex items-center gap-3.5">
        <PersonAvatar id={user.id} name={user.fullName || user.email} size="large" />
        <div className="min-w-0">
          <p className="look-title wrap-anywhere">{user.fullName || "No name yet"}</p>
          <p className="look-body text-ink-2 wrap-anywhere">{user.email}</p>
        </div>
      </div>

      <SettingsPanel id="details" title="Your details" hint="Your name shows to your team and on the quotations you make.">
        <ProfileForm fullName={user.fullName} />
      </SettingsPanel>

      <SettingsPanel id="password" title="Your password">
        <Fold label="Change password">
          <div className="pt-2">
            <NewPasswordForm action={changePassword} submitLabel="Change password" askCurrent />
          </div>
        </Fold>
      </SettingsPanel>

      <SettingsPanel id="look" title="Light or dark">
        <ThemeChoice labelledBy="look-heading" />
      </SettingsPanel>

      <SettingsPanel id="text-size" title="Text size">
        <TextSizeChoice labelledBy="text-size-heading" />
      </SettingsPanel>

      <SettingsPanel id="signout" title="Sign out" hint="Leave LeadMinder on this device. Your work stays saved.">
        <form action="/auth/signout" method="post">
          <button type="submit" className="pill">
            Sign out
          </button>
        </form>
      </SettingsPanel>

      <div className="pb-6">
        <SettingsPanel id="delete" title="Delete account" tone="danger">
          <Fold label="Delete my account">
            <p className="look-body pb-1">This deletes your login and your name. You can&apos;t get it back.</p>
            <p className="look-body pb-4 text-ink-2">
              Businesses where you are the only person are deleted too. In shared businesses, your clients, deals and follow-ups stay with your team.
              If you are the only owner of a shared business, make someone else an owner first.
            </p>
            <ConfirmDelete action={deleteAccount} name="confirmEmail" expected={user.email} label={`Type ${user.email} to confirm`} button="Delete my account" anyCase />
          </Fold>
        </SettingsPanel>
      </div>
    </Page>
  );
}
