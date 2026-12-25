import Link from "next/link";
import { FEATURE_PLAN, PLANS, type Feature } from "@/supabase/functions/_shared/billing";

/** In place of a feature the plan doesn't have: what it does, which plan has it, and the way there. */
export function FeatureLocked({ feature, title, children }: { feature: Feature; title: string; children: React.ReactNode }) {
  const plan = PLANS[FEATURE_PLAN[feature]];
  return (
    <section aria-labelledby={`locked-${feature}`} className="rounded-[20px] border border-line bg-surface p-5">
      <p className="small font-bold text-ink-2">On {plan.name}{FEATURE_PLAN[feature] === "pro" ? " and Max" : ""}</p>
      <h2 id={`locked-${feature}`} className="look-name pt-1">{title}</h2>
      <p className="look-body pt-1 text-ink-2">{children}</p>
      <Link href="/more/plan" className="pill pill-main mt-4 inline-flex">
        See plans
      </Link>
    </section>
  );
}
