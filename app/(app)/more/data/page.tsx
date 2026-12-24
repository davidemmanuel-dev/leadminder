import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/look/page";
import { Section } from "@/components/look/section";
import { Icon } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ConfirmDelete } from "@/components/workspace/confirm-delete";
import { deleteBusiness } from "@/lib/workspace/data-actions";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Your data" };

const PAGE = { current: "/more", back: { href: "/more", label: "More" }, title: "Your data" };

const FILES = [
  { list: "clients", label: "Clients", hint: "Names, phone numbers, emails, labels and notes" },
  { list: "deals", label: "Deals", hint: "Every deal, its value, stage and client" },
  { list: "quotations", label: "Quotations", hint: "One line per item, with each quotation's totals" },
  { list: "follow-ups", label: "Follow-ups", hint: "Planned and finished, with what happened" },
];

export default function DataPage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <ListSkeleton label="Loading" />
        </Page>
      }
    >
      <DataContent />
    </Suspense>
  );
}

async function DataContent() {
  const { membership } = await requireWorkspace("/more/data");
  const { name } = membership.workspace;
  const canDownload = membership.role !== "member";

  return (
    <Page {...PAGE} business={name}>
      <p className="look-body text-ink-2">
        {canDownload
          ? `Download ${name}'s data as spreadsheet files. They open in Excel, Google Sheets or Numbers.`
          : "Only owners and admins can download the business's data."}
      </p>

      {canDownload && (
        <Section id="download" title="Download">
          <ul className="-mx-4 sm:-mx-6">
            {FILES.map(({ list, label, hint }) => (
              <li key={list}>
                {/* A plain link: the browser saves the file. */}
                <a href={`/more/data/${list}`} download className="flex min-h-[60px] items-center gap-3 px-4 py-2.5 -outline-offset-2 hover:bg-green-50 sm:rounded-card sm:px-6">
                  <span aria-hidden="true" className="flex size-10 shrink-0 items-center justify-center rounded-[12px] bg-soft text-ink-2">
                    <Icon name="import" className="size-5" />
                  </span>
                  <span className="min-w-0 flex-1">
                    <span className="look-name block">{label}</span>
                    <span className="look-body block text-ink-2">{hint}</span>
                  </span>
                  <span className="small font-bold text-ink-2">CSV</span>
                </a>
              </li>
            ))}
          </ul>
        </Section>
      )}

      {membership.role === "owner" && (
        <Section id="delete" title="Delete this business">
          <div className="rounded-card border-[1.5px] border-clay-300 p-4">
            <p className="look-body pb-1">
              This deletes <strong className="font-extrabold">{name}</strong> for everyone in it, with all its clients, deals, quotations, follow-ups,
              history and logo.
            </p>
            <p className="look-body pb-4 text-ink-2">You can&apos;t get it back. Download your data first if you might need it. Your own account stays.</p>
            <ConfirmDelete action={deleteBusiness} name="confirmName" expected={name} label={`Type ${name} to confirm`} button="Delete this business" />
          </div>
        </Section>
      )}
    </Page>
  );
}
