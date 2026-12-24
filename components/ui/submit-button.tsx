import { buttonClasses } from "@/components/ui/button";

type SubmitButtonProps = {
  pending: boolean;
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

/**
 * The main button of a form: full width. While the form is sending, the label
 * swaps through a soft blur (animation 3) to a shimmering "Saving…" (14).
 */
export function SubmitButton({ pending, children, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClasses(variant, "md", "w-full py-3")}>
      <ButtonLabel pending={pending} pendingLabel={pendingLabel}>
        {children}
      </ButtonLabel>
    </button>
  );
}

/** A button's label that swaps (3) to a shimmering pending label (14). */
export function ButtonLabel({ pending, pendingLabel, children }: { pending: boolean; pendingLabel: string; children: React.ReactNode }) {
  return pending ? (
    <span key="pending" className="lm-swap">
      <span className="lm-shimmer-text">{pendingLabel}</span>
    </span>
  ) : (
    <span key="idle" className="lm-swap">
      {children}
    </span>
  );
}
