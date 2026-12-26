import { Busy } from "@/components/ui/busy";

type SubmitButtonProps = {
  pending: boolean;
  children: React.ReactNode;
  /** What screen readers hear while it works, such as "Saving…"; on screen, three dots bounce. */
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

export function SubmitButton({ pending, children, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} aria-busy={pending || undefined} className={`pill pill-big w-full ${variant === "primary" ? "pill-main" : ""}`}>
      <Busy pending={pending} label={pendingLabel}>
        {children}
      </Busy>
    </button>
  );
}
