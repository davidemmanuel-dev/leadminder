import type { Metadata } from "next";
import { PRIVATE_PAGE } from "@/lib/seo";
import Link from "next/link";
import { Suspense } from "react";
import { updatePassword } from "@/app/(auth)/actions";
import { AuthHeading } from "@/components/auth/auth-heading";
import { NewPasswordForm } from "@/components/auth/new-password-form";
import { FormAlert } from "@/components/ui/form-alert";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { getCurrentUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Choose a new password", ...PRIVATE_PAGE };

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
        <p className="look-body text-center">
          <Link href="/forgot-password" className="link inline-flex min-h-11 items-center">
            Request a new reset link
          </Link>
        </p>
      </div>
    );
  }
  return <NewPasswordForm action={updatePassword} submitLabel="Save new password" />;
}
