import type { Metadata } from "next";
import Link from "next/link";
import { getTier } from "@/lib/plans/queries";
import { hasFeature } from "@/supabase/functions/_shared/billing";
import { TIPS } from "@/lib/help/tips";
import { Suspense } from "react";
import { Page } from "@/components/look/page";
import { Section } from "@/components/look/section";
import { SettingsIcon } from "@/components/look/settings-list";
import { Icon, type IconName } from "@/components/ui/icon";
import { ListSkeleton } from "@/components/ui/skeleton";
import { ConfirmDelete } from "@/components/workspace/confirm-delete";
import { deleteBusiness } from "@/lib/workspace/data-actions";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Your data" };

const PAGE = { current: "/more", back: { href: "/more", label: "Settings" }, title: "Your data", tip: TIPS.data };

const ICONS = { clients: "clients", deals: "deals", quotations: "quote", "follow-ups": "late" } as const satisfies Record<string, IconName>;

const FILES: { list: keyof typeof ICONS; label: string; hint: string }[] = [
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
  const pdf = hasFeature(await getTier(membership.workspace.id), "pdf");

  return (
    <Page {...PAGE} business={name}>
      <p className="look-body text-ink-2">
        {canDownload
          ? `Download ${name}'s lists to keep a copy, print them or use them somewhere else.`
          : "Only owners and admins can download the business's data."}
      </p>

      {canDownload && (
        <Section id="download" title="Download">
          <ul className="settings-card">
            {FILES.map(({ list, label, hint }) => (
              <li key={list} className="flex flex-col gap-3 px-4 py-4 sm:flex-row sm:items-center sm:px-5">
                <div className="flex min-w-0 flex-1 items-center gap-3.5">
                  <SettingsIcon name={ICONS[list]} />
                  <span className="min-w-0">
                    <span className="look-name block">{label}</span>
                    <span className="look-body block text-ink-2">{hint}</span>
                  </span>
                </div>
                {/* Plain links: the browser saves the file. */}
                <div className="flex gap-2 pl-[54px] sm:pl-0">
                  {pdf ? (
                    <a href={`/more/data/${list}?format=pdf`} download className="pill" aria-label={`Download ${label.toLowerCase()} as PDF`}>
                      <Icon name="pdf" className="size-4" />
                      PDF
                    </a>
                  ) : (
                    <Link href="/more/plan" className="pill" aria-label={`PDF on Max: see plans to download ${label.toLowerCase()} as PDF`}>
                      <Icon name="pdf" className="size-4" />
                      PDF on Max
                    </Link>
                  )}
                  <a href={`/more/data/${list}`} download className="pill" aria-label={`Download ${label.toLowerCase()} as a spreadsheet (CSV)`}>
                    <Icon name="import" className="size-4" />
                    Spreadsheet
                  </a>
                </div>
              </li>
            ))}
          </ul>
          <p className="look-body px-1 pt-3 text-ink-2">PDF is best for reading and printing. Spreadsheet (CSV) opens in Excel, Google Sheets or Numbers, with every detail.</p>
        </Section>
      )}

      {membership.role === "owner" && (
        <Section id="delete" title="Delete this business">
          <div className="rounded-card border-[1.5px] border-clay-300 p-4">
            <p className="look-body pb-1">
              This deletes <strong className="font-extrabold">{name}</strong> for everyone in it, with all its clients, deals, quotations, follow-ups,
              history and logo.
            </p>
            <p className="look-body pb-4 text-ink-2">You can&apos;t get it back. Download your data first if you might need it. A paid plan is cancelled too, so you aren&apos;t charged again. Your own account stays.</p>
            <ConfirmDelete action={deleteBusiness} name="confirmName" expected={name} label={`Type ${name} to confirm`} button="Delete this business" />
          </div>
        </Section>
      )}
    </Page>
  );
}
