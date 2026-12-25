import { FREE_CLIENTS, PAID_PEOPLE } from "@/supabase/functions/_shared/billing";

/** What to say when the database refuses something because the plan is full. */
export const PLAN_LIMIT_MESSAGES: Record<string, string> = {
  plan_client_limit: `You've reached ${FREE_CLIENTS} clients, the most on the free plan. Upgrade on the Plan page to add more.`,
  plan_member_limit: `There's no room for another person on your plan. The paid plan has room for ${PAID_PEOPLE}; see the Plan page.`,
};

export function planLimitMessage(error: { message?: string } | null | undefined) {
  return (error?.message && PLAN_LIMIT_MESSAGES[error.message]) || null;
}
