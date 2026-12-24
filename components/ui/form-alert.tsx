type FormAlertProps = {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
};

const STYLES = {
  error: "border-red-500/40 bg-red-500/10 text-danger",
  success: "border-emerald-500/40 bg-emerald-500/10 text-success",
  info: "border-accent bg-accent-soft text-accent",
} as const;

/** A message box for form results. Errors are announced immediately by screen readers. */
export function FormAlert({ tone, children }: FormAlertProps) {
  return (
    <div
      role={tone === "error" ? "alert" : "status"}
      className={`rounded-lg border p-3 text-sm ${STYLES[tone]}`}
    >
      {children}
    </div>
  );
}
