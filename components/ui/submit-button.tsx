type SubmitButtonProps = {
  pending: boolean;
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

export function SubmitButton({ pending, children, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} className={`pill pill-big w-full ${variant === "primary" ? "pill-main" : ""}`}>
      {/* The label swaps through a short blur; "Saving…" has a soft light passing over it. */}
      <span key={pending ? "pending" : "ready"} className={`text-swap ${pending ? "shimmer-text" : ""}`}>
        {pending ? pendingLabel : children}
      </span>
    </button>
  );
}
