import type { Metadata } from "next";
import { ArrowLeft } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DealForm } from "@/components/deals/deal-form";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { listTeammates } from "@/lib/contacts/queries";
import { updateDeal } from "@/lib/deals/actions";
import { getDeal, listContactOptions } from "@/lib/deals/queries";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Edit deal" };

export default function EditDealPage({ params }: PageProps<"/deals/[id]/edit">) {
  return (
    <div className="max-w-2xl space-y-6">
      <Suspense fallback={<FormSkeleton fields={5} />}>
        <EditDeal params={params} />
      </Suspense>
    </div>
  );
}

async function EditDeal({ params }: Pick<PageProps<"/deals/[id]/edit">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/deals/${id}/edit`);
  const deal = await getDeal(membership.workspace.id, id);
  if (!deal) notFound();
  const [contacts, teammates] = await Promise.all([listContactOptions(membership.workspace.id), listTeammates(membership.workspace.id)]);
  // Keep the deal's own contact selectable even if it falls outside the option list.
  if (!contacts.some((c) => c.id === deal.contact.id)) contacts.unshift({ id: deal.contact.id, name: deal.contact.full_name });

  return (
    <>
      <div>
        <Link href={`/deals/${deal.id}`} className="inline-flex items-center gap-1.5 text-sm text-slate-400 hover:text-white">
          <ArrowLeft aria-hidden="true" className="size-4" />
          {deal.title}
        </Link>
        <h1 className="mt-2 text-3xl font-semibold tracking-tight">Edit deal</h1>
      </div>
      <DealForm
        action={updateDeal}
        dealId={deal.id}
        contacts={contacts}
        teammates={teammates}
        currency={deal.currency}
        defaults={{
          title: deal.title,
          contactId: deal.contact.id,
          service: deal.service ?? "",
          value: deal.value ?? "",
          expectedCloseDate: deal.expected_close_date ?? "",
          stage: deal.stage,
          lostReason: deal.lost_reason ?? "",
          ownerId: deal.owner_id ?? "",
        }}
        submitLabel="Save changes"
        cancelHref={`/deals/${deal.id}`}
      />
    </>
  );
}
