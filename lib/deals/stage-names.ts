import { RENAMABLE_STAGES, STAGE_NAME_MAX, type StageNames } from "@/lib/business/types";
import { STAGE_DOTS } from "@/lib/deals/stages";
import { STAGE_LABELS, STAGES, type Stage } from "@/lib/validation/deal";

/**
 * The names a business sees for its stages: its own (Settings > Deal stages, or its business
 * type's starter words) where it has one, otherwise LeadMinder's. "Won" and "Lost" never change.
 */
export function stageLabels(names?: StageNames | Record<string, unknown> | null): Record<Stage, string> {
  const labels = { ...STAGE_LABELS };
  for (const stage of RENAMABLE_STAGES) {
    const name = names?.[stage];
    if (typeof name === "string" && name.trim() && name.length <= STAGE_NAME_MAX) labels[stage] = name.trim();
  }
  return labels;
}

/** The stage choices for a drop-down or sheet, in pipeline order, with their colours. */
export function stageOptions(labels: Record<Stage, string>) {
  return STAGES.map((value) => ({ value, label: labels[value], dot: STAGE_DOTS[value] }));
}
