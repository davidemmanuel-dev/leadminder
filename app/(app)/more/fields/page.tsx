import type { Metadata } from "next";
import { Suspense } from "react";
import { TopBar } from "@/components/look/top-bar";
import { FieldList } from "@/components/clients/field-list";
import { BackLink } from "@/components/ui/back-link";
import { ListSkeleton } from "@/components/ui/skeleton";
import { listClientFields } from "@/lib/clients/field-queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Client details" };

const PAGE = "mx-auto max-w-[640px] px-4 pt-2 sm:px-6";

export default function FieldsPage() {
  return (
    <Suspense
      fallback={
        <>
          <TopBar current="/more" />
          <main id="content" className={PAGE}>
            <BackLink href="/business">Business</BackLink>
            <h1 className="look-title flex min-h-11 items-center">Client details</h1>
            <ListSkeleton label="Loading your client details" />
          </main>
        </>
      }
    >
      <Fields />
    </Suspense>
  );
}

async function Fields() {
  const { membership } = await requireWorkspace("/more/fields");
  const { id, name } = membership.workspace;
  const fields = await listClientFields(id);
  return (
    <>
      <TopBar current="/more" business={name} />
      <main id="content" className={`${PAGE} animate-slide-in`}>
        <BackLink href="/business">Business</BackLink>
        <FieldList fields={fields} businessName={name} canEdit={membership.role !== "member"} />
      </main>
    </>
  );
}
