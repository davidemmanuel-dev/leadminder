import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
import { Suspense } from "react";
import { AuthHeading } from "@/components/auth/auth-heading";
import { LoginForm } from "@/components/auth/login-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";

export const metadata: Metadata = publicPage({ title: "Sign in", description: "Sign in to LeadMinder to see who is waiting to hear from you today, your clients, deals and quotations.", path: "/login" });

export default function LoginPage() {
  return (
    <>
      <AuthHeading title="Sign in" subtitle="Welcome back. Your follow-ups are waiting." />
      <Suspense fallback={<FormSkeleton />}>
        <LoginForm />
      </Suspense>
    </>
  );
}
