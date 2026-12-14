import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-heading";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading
        title="Create your account"
        subtitle="Start managing your leads and clients in one place."
      />
      <RegisterForm />
    </>
  );
}
