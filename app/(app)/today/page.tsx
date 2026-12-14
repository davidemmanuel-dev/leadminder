import type { Metadata } from "next";
import Link from "next/link";
import { Suspense } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Today" };

export default function TodayPage({ searchParams }: PageProps<"/today">) {
  return (
    <Suspense fallback={<div className="h-8 w-64 rounded bg-slate-800" />}>
      <TodayContent searchParams={searchParams} />
    </Suspense>
  );
}

async function TodayContent({ searchParams }: Pick<PageProps<"/today">, "searchParams">) {
  const { user, membership } = await requireWorkspace("/today");
  const { password, joined, left } = await searchParams;
  const firstName = user.fullName.split(" ")[0] || "there";

  return (
    <div className="space-y-6">
      {password === "updated" && <FormAlert tone="success">Your password has been updated.</FormAlert>}
      {joined && <FormAlert tone="success">Welcome! You&apos;ve joined {membership.workspace.name}.</FormAlert>}
      {left && <FormAlert tone="info">You&apos;ve left the workspace.</FormAlert>}
      <div>
        <p className="text-sm text-slate-400">{membership.workspace.name}</p>
        <h1 className="text-3xl font-semibold">Hello, {firstName}</h1>
      </div>
      <section className="rounded-xl border border-dashed border-slate-700 p-8">
        <h2 className="text-lg font-semibold">Your follow-ups will appear here</h2>
        <p className="mt-2 max-w-prose text-slate-400">
          This is where you&apos;ll see who to contact today and what&apos;s overdue. Follow-ups are
          coming soon; for now, start by adding the people you&apos;re talking to.
        </p>
        <Link href="/contacts/new" className="mt-4 inline-block font-medium text-violet-300 hover:text-violet-200">
          Add a contact →
        </Link>
      </section>
    </div>
  );
}
