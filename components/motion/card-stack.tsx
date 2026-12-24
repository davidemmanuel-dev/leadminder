import { Mail, MessageCircle, Phone } from "lucide-react";

/**
 * Animation 9, card stack hover: three little cards (call, WhatsApp, email)
 * that fan out with a spring overshoot. Decoration only.
 */
export function CardStack() {
  const cards = [
    { icon: Mail, label: "Email", tone: "bg-sky-500/15 text-sky-600 dark:text-sky-300" },
    { icon: MessageCircle, label: "WhatsApp", tone: "bg-emerald-500/15 text-emerald-600 dark:text-emerald-300" },
    { icon: Phone, label: "Call", tone: "bg-violet-500/15 text-violet-600 dark:text-violet-300" },
  ];
  return (
    <div aria-hidden="true" className="lm-stack relative mx-auto h-32 w-48 shrink-0">
      {cards.map(({ icon: Icon, label, tone }) => (
        <div key={label} className="absolute inset-0 m-auto flex h-24 w-32 flex-col justify-between rounded-xl border border-line bg-surface p-3 shadow-md shadow-black/5">
          <span className={`grid size-8 place-items-center rounded-lg ${tone}`}>
            <Icon className="size-4" />
          </span>
          <span className="text-xs font-medium text-muted">{label}</span>
        </div>
      ))}
    </div>
  );
}
