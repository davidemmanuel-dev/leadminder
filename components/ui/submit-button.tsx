type SubmitButtonProps = {
  pending: boolean;
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

export function SubmitButton({ pending, children, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} className={`btn w-full ${variant === "primary" ? "btn-main" : "btn-plain"}`}>
      {pending ? pendingLabel : children}
    </button>
  );
}
