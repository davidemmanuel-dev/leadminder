type FormAlertProps = {
  tone: "error" | "success" | "info";
  children: React.ReactNode;
};

const STYLES = {
  error: "bg-clay-100 text-clay-900",
  success: "bg-green-100 text-green-900",
  info: "bg-soft text-ink",
} as const;

/** A message box for form results. Errors are announced immediately by screen readers. */
export function FormAlert({ tone, children }: FormAlertProps) {
  return (
    <div role={tone === "error" ? "alert" : "status"} className={`rounded-[14px] px-4 py-3 text-[15px] font-semibold ${STYLES[tone]}`}>
      {children}
    </div>
  );
}
