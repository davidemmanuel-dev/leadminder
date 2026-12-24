import type { Metadata } from "next";
import { AuthHeading } from "@/components/auth/auth-heading";
import { GoogleButton } from "@/components/auth/google-button";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = { title: "Create your account" };

export default function RegisterPage() {
  return (
    <>
      <AuthHeading
        title="Create your account"
        subtitle="Then add the first person waiting to hear from you."
      />
      <GoogleButton />
      <RegisterForm />
    </>
  );
}
