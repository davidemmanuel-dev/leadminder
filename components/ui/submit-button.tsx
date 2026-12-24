import { buttonClasses } from "@/components/ui/button";

type SubmitButtonProps = {
  pending: boolean;
  children: React.ReactNode;
  pendingLabel: string;
  variant?: "primary" | "secondary";
};

/** The main button of a form: full width, shows a "working" label while the form is sending. */
export function SubmitButton({ pending, children, pendingLabel, variant = "primary" }: SubmitButtonProps) {
  return (
    <button type="submit" disabled={pending} aria-disabled={pending} className={buttonClasses(variant, "md", "w-full py-3")}>
      {pending ? pendingLabel : children}
    </button>
  );
}
