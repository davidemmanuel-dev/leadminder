type SubmitButtonProps = {
  pending: boolean;
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

export function SubmitButton({ pending, children, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} className={`pill pill-big w-full ${variant === "primary" ? "pill-main" : ""}`}>
      {pending ? pendingLabel : children}
    </button>
  );
}
