import type { Metadata } from "next";
import { Suspense } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { requireUser } from "@/lib/auth/user";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense fallback={<div className="h-8 w-64 rounded bg-slate-800" />}>
      <TodayContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const user = await requireUser("/today");
  const { password } = await searchParams;
  const firstName = user.fullName.split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      {password === "updated" && <FormAlert tone="success">Your password has been updated.</FormAlert>}
      <h1 className="text-3xl font-semibold">Hello, {firstName}</h1>
      <section className="rounded-xl border border-dashed border-slate-700 p-8">
        <h2 className="text-lg font-semibold">Your follow-ups will appear here</h2>
        <p className="mt-2 max-w-prose text-slate-400">
          This is where you&apos;ll see who to contact today and what&apos;s overdue. Business
          workspaces, contacts and follow-ups are being built next.
        </p>
      </section>
    </div>
  );
}
