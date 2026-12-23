import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { ProfileForm } from "@/components/auth/profile-form";
import { Page } from "@/components/look/page";
import { Facts, Section } from "@/components/look/section";
import { FormSkeleton } from "@/components/ui/form-skeleton";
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
      <Section id="details" title="Details">
        <div className="flex flex-col gap-5">
          <Facts facts={[{ label: "Email", value: user.email }]} />
          <ProfileForm fullName={user.fullName} />
        </div>
      </Section>
      <Section id="password" title="Change password">
        <NewPasswordForm action={changePassword} submitLabel="Change password" askCurrent />
      </Section>
    </Page>
  );
}
