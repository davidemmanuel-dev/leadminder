import type { Metadata } from "next";
import { Suspense } from "react";
import { ImportWizard } from "@/components/contacts/import-wizard";
import { TopBar } from "@/components/look/top-bar";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Add many clients" };

export default function ImportPage() {
  return (
    <>
      <Suspense fallback={<TopBar current="/contacts" />}>
        <BusinessBar />
      </Suspense>
      <main id="content" className="mx-auto max-w-[640px] px-4 pt-2 sm:px-6">
        <ImportWizard />
      </main>
    </>
  );
}

async function BusinessBar() {
  const { membership } = await requireWorkspace("/contacts/import");
  return <TopBar current="/contacts" business={membership.workspace.name} />;
}
