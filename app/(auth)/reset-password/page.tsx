import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { updatePassword } from "@/app/(auth)/actions";
import { AuthHeading } from "@/components/auth/auth-heading";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { getCurrentUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Choose a new password" };

export default function ResetPasswordPage() {
  return (
    <>
      <AuthHeading title="Choose a new password" />
      <Suspense fallback={<FormSkeleton />}>
        <ResetPasswordContent />
      </Suspense>
    </>
  );
}

async function ResetPasswordContent() {
  // The reset link signs the user in. Without a session, the link was not used or has expired.
  const user = await getCurrentUser();
  if (!user) {
    return (
      <div className="space-y-5">
        <FormAlert tone="error">
          This page only works from the link in your password reset email, and that link may have
          expired.
        </FormAlert>
        <p className="text-center text-sm">
          <Link href="/forgot-password" className="font-medium text-violet-300 hover:text-violet-200">
            Request a new reset link
          </Link>
        </p>
      </div>
    );
  }
  return <NewPasswordForm action={updatePassword} submitLabel="Save new password" />;
}
