type FormAlertProps = {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
};

const STYLES = {
  error: "border-danger/40 bg-danger-soft text-danger",
  success: "border-success/40 bg-success-soft text-success",
  info: "border-accent/40 bg-accent-soft text-accent",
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
