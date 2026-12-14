type FormAlertProps = {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
};

const STYLES = {
  error: "border-red-500/40 bg-red-500/10 text-red-200",
  success: "border-emerald-500/40 bg-emerald-500/10 text-emerald-200",
  info: "border-violet-500/40 bg-violet-500/10 text-violet-200",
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
