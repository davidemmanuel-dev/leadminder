import { FREE_CLIENTS, PLANS } from "@/supabase/functions/_shared/billing";

/** What to say when the database refuses something because the plan is full. */
export const PLAN_LIMIT_MESSAGES: Record<string, string> = {
  plan_client_limit: `You've reached ${FREE_CLIENTS} clients, the most on the free plan. Upgrade on the Plan page to add more.`,
  plan_member_limit: `There's no room for another person on your plan. Pro has room for ${PLANS.pro.people} people and Max for ${PLANS.max.people}; see the Plan page.`,
  plan_feature: "This is part of a paid plan. See the Plan page.",
};

export function planLimitMessage(error: { message?: string } | null | undefined) {
  return (error?.message && PLAN_LIMIT_MESSAGES[error.message]) || null;
}
