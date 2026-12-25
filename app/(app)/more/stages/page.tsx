import type { Metadata } from "next";
import { Suspense } from "react";
import { Page } from "@/components/look/page";
import { Facts, Section } from "@/components/look/section";
import { ListSkeleton } from "@/components/ui/skeleton";
import { StageNamesForm } from "@/components/workspace/stage-names-form";
import { BUSINESS_PRESETS, isBusinessType, RENAMABLE_STAGES } from "@/lib/business/types";
import { stageLabels } from "@/lib/deals/stage-names";
import { TIPS } from "@/lib/help/tips";
import { requireWorkspace } from "@/lib/workspace/current";

export const metadata: Metadata = { title: "Business type and stages" };

const PAGE = { current: "/more", back: { href: "/business", label: "Business" }, title: "Business type and stages", tip: TIPS.stages };

export default function StagesPage() {
  return (
    <Suspense
      fallback={
        <Page {...PAGE}>
          <ListSkeleton label="Loading your stages" />
        </Page>
      }
    >
      <StagesContent />
    </Suspense>
  );
}

async function StagesContent() {
  const { membership } = await requireWorkspace("/more/stages");
  const { name, business_type, stage_names } = membership.workspace;
  const type = isBusinessType(business_type) ? business_type : "other";
  const canEdit = membership.role !== "member";
  const labels = stageLabels(stage_names);
  const own = Object.fromEntries(RENAMABLE_STAGES.flatMap((stage) => (typeof stage_names[stage] === "string" ? [[stage, stage_names[stage] as string]] : [])));

  return (
    <Page {...PAGE} business={name}>
      <p className="look-body text-ink-2">
        {canEdit
          ? "Call each step of a deal what you call it in your business. Everyone in your team sees the same names."
          : "Only owners and admins can change these."}
      </p>
      <Section id="stages" title="Your words">
        {canEdit ? (
          <StageNamesForm businessType={type} stageNames={own} />
        ) : (
          <Facts
            facts={[
              { label: "Kind of business", value: BUSINESS_PRESETS[type].label },
              ...RENAMABLE_STAGES.map((stage, index) => ({ label: `Stage ${index + 1}`, value: labels[stage] })),
              { label: "Then", value: `${labels.won} or ${labels.lost}` },
            ]}
          />
        )}
      </Section>
    </Page>
  );
}
