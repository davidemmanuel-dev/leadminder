import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { Suspense } from "react";
import { DealForm } from "@/components/deals/deal-form";
import { Page } from "@/components/look/page";
import { FormSkeleton } from "@/components/ui/form-skeleton";
import { listTeammates } from "@/lib/contacts/queries";
import { updateDeal } from "@/lib/deals/actions";
import { getDeal, listContactOptions, listRecentContactIds } from "@/lib/deals/queries";
import { todayIn } from "@/lib/format/date";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Edit deal" };

const PAGE = { current: "/deals", title: "Edit deal" };

export default function EditDealPage({ params }: PageProps<"/deals/[id]/edit">) {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <FormSkeleton fields={5} />
        </Page>
      }
    >
      <EditDeal params={params} />
    </Suspense>
  );
}

async function EditDeal({ params }: Pick<PageProps<"/deals/[id]/edit">, "params">) {
  const { id } = await params;
  const { membership } = await requireWorkspace(`/deals/${id}/edit`);
  const deal = await getDeal(membership.workspace.id, id);
  if (!deal) notFound();
  const [contacts, recentIds, teammates] = await Promise.all([
    listContactOptions(membership.workspace.id),
    listRecentContactIds(membership.workspace.id),
    listTeammates(membership.workspace.id),
  ]);
  // Keep the deal's own contact selectable even if it falls outside the option list.
  if (!contacts.some((c) => c.id === deal.contact.id)) contacts.unshift({ id: deal.contact.id, name: deal.contact.full_name, company: null });

  return (
    <Page {...PAGE} business={membership.workspace.name} back={{ href: `/deals/${deal.id}`, label: deal.title }}>
      <DealForm
        action={updateDeal}
        dealId={deal.id}
        contacts={contacts}
        recentIds={recentIds}
        teammates={teammates}
        currency={deal.currency}
        today={todayIn(membership.workspace.timezone)}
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
    </Page>
  );
}
