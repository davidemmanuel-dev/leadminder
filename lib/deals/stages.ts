import { OPEN_STAGES, STAGE_LABELS, STAGES, type Stage } from "@/lib/validation/deal";

/** What each stage means, in plain words. */
export const STAGE_HINTS: Record<Stage, string> = {
  new: "They just got in touch",
  contacted: "You've talked",
  qualified: "They want it and can pay",
  proposal_sent: "They have your price",
  negotiation: "Agreeing the last details",
  won: "They said yes",
  lost: "It didn't work out",
};

/** Colours from app/theme.css. */
export const STAGE_DOTS: Record<Stage, string> = {
  new: "var(--ink-3)",
  contacted: "var(--gold-300)",
  qualified: "var(--gold-500)",
  proposal_sent: "var(--clay-500)",
  negotiation: "var(--green-300)",
  won: "var(--green-500)",
  lost: "var(--clay-300)",
};

/** LeadMinder's own stage names; a business's own come from stageOptions() in lib/deals/stage-names.ts. */
export const STAGE_OPTIONS = STAGES.map((value) => ({ value, label: STAGE_LABELS[value], dot: STAGE_DOTS[value] }));

/** From first hello to won: how many steps there are, and how many this deal has taken. */
export const STEP_COUNT = OPEN_STAGES.length + 1;
export function stepsTaken(stage: Stage) {
  return stage === "lost" ? 0 : STAGES.indexOf(stage) + 1;
}

/** The Deals page's groups, closest to paying first. */
export const DEAL_GROUPS: { key: string; label: string; stages: Stage[] }[] = [
  { key: "close", label: "Closest to paying", stages: ["negotiation", "proposal_sent"] },
  { key: "early", label: "Still early", stages: ["qualified", "contacted", "new"] },
  { key: "won", label: "Won", stages: ["won"] },
  { key: "lost", label: "Lost", stages: ["lost"] },
];
