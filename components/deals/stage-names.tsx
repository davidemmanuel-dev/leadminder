"use client";

import { createContext, use } from "react";
import { SOURCE_SUGGESTIONS } from "@/lib/validation/contact";
import { STAGE_LABELS, type Stage } from "@/lib/validation/deal";

/**
 * The business's own words, given once by the app layout: its stage names (lib/deals/stage-names.ts)
 * and the "Found you through" buttons for its kind of business (lib/business/types.ts).
 */
const StageNamesContext = createContext<Record<Stage, string>>(STAGE_LABELS);
const SourcesContext = createContext<string[]>(SOURCE_SUGGESTIONS);

export function StageNamesProvider({ labels, sources, children }: { labels: Record<Stage, string>; sources: string[]; children: React.ReactNode }) {
  return (
    <StageNamesContext value={labels}>
      <SourcesContext value={sources}>{children}</SourcesContext>
    </StageNamesContext>
  );
}

export function useStageLabels() {
  return use(StageNamesContext);
}

/** "Found you through" buttons for this kind of business, ending with "Other". */
export function useSourceSuggestions() {
  return use(SourcesContext);
}

/** One stage's name, as this business calls it. Usable inside server components. */
export function StageName({ stage }: { stage: Stage }) {
  return useStageLabels()[stage];
}
