import type { Metadata } from "next";
import { publicPage } from "@/lib/seo";
import { AuthHeading } from "@/components/auth/auth-heading";
import { RegisterForm } from "@/components/auth/register-form";

export const metadata: Metadata = publicPage({ title: "Create your free account", description: "Sign up free in a minute. Keep every client, WhatsApp chat, deal and quotation in one place, and get reminded who to follow up with each morning.", path: "/register" });

export default function RegisterPage() {
  return (
    <>
      <AuthHeading
        title="Create your account"
        subtitle="Then add the first person waiting to hear from you."
      />
      <RegisterForm />
    </>
  );
}
