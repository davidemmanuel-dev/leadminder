import { z } from "zod";

/** The fixed pipeline, in order (ADR 0003). The database enforces the same list. */
export const STAGES = ["new", "contacted", "qualified", "proposal_sent", "negotiation", "won", "lost"] as const;
export type Stage = (typeof STAGES)[number];

export const STAGE_LABELS: Record<Stage, string> = {
  new: "New",
  contacted: "Contacted",
  qualified: "Qualified",
  proposal_sent: "Proposal sent",
  negotiation: "Negotiation",
  won: "Won",
  lost: "Lost",
};

/** Stages of a deal that is still in play. */
export const OPEN_STAGES = ["new", "contacted", "qualified", "proposal_sent", "negotiation"] as const satisfies readonly Stage[];

export function isOpenStage(stage: Stage) {
  return (OPEN_STAGES as readonly Stage[]).includes(stage);
}

/** The stage after this one, for the "move on" button; null once won or lost. */
export function nextStage(stage: Stage): Stage | null {
  const i = OPEN_STAGES.indexOf(stage as (typeof OPEN_STAGES)[number]);
  if (i === -1) return null;
  return i === OPEN_STAGES.length - 1 ? "won" : OPEN_STAGES[i + 1];
}

/** Turns "" into undefined so optional fields can be left blank. */
const blankToUndefined = (value: unknown) =>
  typeof value === "string" && value.trim() === "" ? undefined : value;

const optionalText = (max: number, label: string) =>
  z.preprocess(
    blankToUndefined,
    z.string().trim().max(max, `${label} must be ${max} characters or fewer.`).optional(),
  );

/**
 * Reads an amount such as "250,000" or "1500.5" into a plain decimal string
 * ("250000", "1500.5"). Money stays a string: it is never turned into a
 * JavaScript number, so nothing is lost to rounding (ADR 0004). Returns null
 * for anything that isn't a non-negative amount with at most 2 decimals and
 * 12 whole digits (the database column is numeric(14,2)).
 */
export function normalizeAmount(text: string): string | null {
  const cleaned = text.trim().replace(/[\s,]/g, "");
  const match = /^(\d{1,12})(?:\.(\d{1,2}))?$/.exec(cleaned);
  if (!match) return null;
  const whole = match[1].replace(/^0+(?=\d)/, "");
  return match[2] ? `${whole}.${match[2]}` : whole;
}

/** True for a real calendar date written as YYYY-MM-DD (what date inputs send). */
export function isIsoDate(text: string) {
  if (!/^\d{4}-\d{2}-\d{2}$/.test(text)) return false;
  const [y, m, d] = text.split("-").map(Number);
  const date = new Date(Date.UTC(y, m - 1, d));
  return y >= 2000 && y <= 2100 && date.getUTCMonth() === m - 1 && date.getUTCDate() === d;
}

export const dealSchema = z
  .object({
    title: z
      .string({ error: "Give the deal a short title." })
      .trim()
      .min(1, "Give the deal a short title.")
      .max(200, "Use no more than 200 characters."),
    contactId: z.uuid({ error: "Choose who the deal is with." }),
    service: optionalText(200, "Service"),
    value: z.preprocess(
      blankToUndefined,
      z
        .string()
        .transform((text, ctx) => {
          const amount = normalizeAmount(text);
          if (amount === null) {
            ctx.addIssue({ code: "custom", message: "Enter an amount like 250000 or 1500.50, with no currency sign." });
            return z.NEVER;
          }
          return amount;
        })
        .optional(),
    ),
    expectedCloseDate: z.preprocess(
      blankToUndefined,
      z.string().refine(isIsoDate, "Enter a real date.").optional(),
    ),
    stage: z.enum(STAGES, { error: "Choose a stage." }),
    lostReason: optionalText(500, "Reason"),
    ownerId: z.preprocess(blankToUndefined, z.uuid({ error: "Choose a teammate from the list." }).optional()),
  })
  .superRefine((deal, ctx) => {
    if (deal.stage === "lost" && !deal.lostReason) {
      ctx.addIssue({ code: "custom", path: ["lostReason"], message: "Say briefly why the deal was lost." });
    }
  });

export type DealInput = z.infer<typeof dealSchema>;

export const DEAL_FIELDS = [
  "title",
  "contactId",
  "service",
  "value",
  "expectedCloseDate",
  "stage",
  "lostReason",
  "ownerId",
] as const;

/** Shape of the database row's editable columns. */
export function toDealRow(input: DealInput) {
  return {
    title: input.title,
    contact_id: input.contactId,
    service: input.service ?? null,
    // Sent as the exact decimal string, e.g. "1500.50"; the database stores it
    // as numeric. The generated types call the column a number, hence the cast.
    value: (input.value ?? null) as unknown as number | null,
    expected_close_date: input.expectedCloseDate ?? null,
    stage: input.stage,
    // Only a lost deal keeps its reason (the database clears it otherwise too).
    lost_reason: input.stage === "lost" ? (input.lostReason ?? null) : null,
    owner_id: input.ownerId ?? null,
  };
}

/** A quick stage change from the board or the deal page. */
export const moveDealSchema = z
  .object({
    dealId: z.uuid(),
    stage: z.enum(STAGES, { error: "Choose a stage." }),
    lostReason: optionalText(500, "Reason"),
    /** Undoing a win: what the client was before it made them a customer. */
    clientWas: z.preprocess((v) => v || undefined, z.enum(["lead", "inactive"]).optional()),
  })
  .superRefine((move, ctx) => {
    if (move.stage === "lost" && !move.lostReason) {
      ctx.addIssue({ code: "custom", path: ["lostReason"], message: "Say briefly why the deal was lost." });
    }
  });

export const DEAL_VIEWS = ["list", "board"] as const;
export type DealView = (typeof DEAL_VIEWS)[number];

export const dealFiltersSchema = z.object({
  view: z.preprocess((v) => (v === "board" ? "board" : "list"), z.enum(DEAL_VIEWS)),
  stage: z.preprocess((v) => ((STAGES as readonly string[]).includes(v as string) ? v : undefined), z.enum(STAGES).optional()),
  page: z.preprocess((v) => {
    const n = Number(v);
    return Number.isInteger(n) && n >= 1 && n <= 1000 ? n : 1;
  }, z.number()),
});

export type DealFilters = z.infer<typeof dealFiltersSchema>;
