import type { Metadata } from "next";
import { Suspense } from "react";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { ProfileForm } from "@/components/auth/profile-form";
import { BackLink } from "@/components/ui/back-link";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { requireUser } from "@/lib/auth/user";
import { changePassword } from "./actions";

export const metadata: Metadata = { title: "Profile" };

export default function ProfilePage() {
  return (
    <div className="flex animate-slide-in flex-col gap-8">
      <div>
        <BackLink href="/more">More</BackLink>
        <h1 className="title-sub mt-2">Your profile</h1>
      </div>
      <Suspense fallback={<FormSkeleton fields={1} />}>
        <ProfileDetails />
      </Suspense>
      <section className="space-y-4">
        <h2 className="text-lg font-extrabold">Change password</h2>
        <NewPasswordForm action={changePassword} submitLabel="Change password" askCurrent />
      </section>
    </div>
  );
}

async function ProfileDetails() {
  const user = await requireUser("/profile");
  return (
    <section className="space-y-4">
      <h2 className="text-lg font-extrabold">Details</h2>
      <div>
        <p className="text-sm font-medium text-ink">Email</p>
        <p className="mt-1 text-ink-2">{user.email}</p>
      </div>
      <ProfileForm fullName={user.fullName} />
    </section>
  );
}
