import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { ThemePicker } from "@/components/theme";
import { ProfileForm } from "@/components/auth/profile-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { requireUser } from "@/lib/auth/user";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="max-w-md space-y-10">
      <h1 className="text-3xl font-bold">Your profile</h1>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <ProfileDetails />
      </Suspense>
      <section className="space-y-4">
        <h2 className="text-lg font-semibold">Change password</h2>
        <NewPasswordForm action={changePassword} submitLabel="Change password" askCurrent />
      </section>
      <ThemePicker />
    </div>
  );
}

async function ProfileDetails() {
  const user = await requireUser("/profile");
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-semibold">Details</h2>
      <div>
        <p className="text-sm font-medium text-ink">Email</p>
        <p className="mt-1 text-muted">{user.email}</p>
      </div>
      <ProfileForm fullName={user.fullName} />
    </section>
  );
}
