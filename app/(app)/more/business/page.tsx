import type { Metadata } from "next";
import { TIPS } from "@/lib/help/tips";
import { Suspense } from "react";
import { Page } from "@/components/look/page";
import { Facts, Section } from "@/components/look/section";
import { ListSkeleton } from "@/components/ui/skeleton";
import { BusinessForm, LogoForm } from "@/components/workspace/business-form";
import { CURRENCY_OPTIONS, timeZoneOptions } from "@/lib/validation/workspace";
import { getBusiness, logoUrl } from "@/lib/workspace/business";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Business details" };

const PAGE = { current: "/more", back: { href: "/more", label: "More" }, title: "Business details", tip: TIPS.business };

export default function BusinessPage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <ListSkeleton label="Loading your business" />
        </Page>
      }
    >
      <BusinessContent />
    </Suspense>
  );
}

async function BusinessContent() {
  const { membership } = await requireWorkspace("/more/business");
  const business = await getBusiness(membership.workspace.id);
  const logo = await logoUrl(business.logo_path);
  const canEdit = membership.role !== "member";

  return (
    <Page {...PAGE} business={business.name}>
      <p className="look-body text-ink-2">
        {canEdit ? "How your business appears in LeadMinder, and later on your quotations." : "Only owners and admins can change these."}
      </p>
      <Section id="logo" title="Logo">
        <LogoForm name={business.name} logo={logo} canEdit={canEdit} />
      </Section>
      {canEdit ? (
        <Section id="details" title="Details">
          <BusinessForm business={business} timeZones={timeZoneOptions()} />
        </Section>
      ) : (
        <Section id="details" title="Details">
          <Facts
            facts={[
              { label: "Name", value: business.name },
              { label: "Phone", value: business.phone },
              { label: "Email", value: business.email },
              { label: "Address", value: business.address },
              { label: "Currency", value: CURRENCY_OPTIONS.find((c) => c.code === business.currency)?.label ?? business.currency },
              { label: "Time zone", value: business.timezone.replaceAll("_", " ") },
            ]}
          />
        </Section>
      )}
    </Page>
  );
}
