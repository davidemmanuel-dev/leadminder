/**
 * While a button is working, three dots bounce in place of its words. The words stay underneath,
 * hidden, so the button keeps its size; screen readers hear the label (such as "Saving…") as the
 * button's name instead.
 */
export function Busy({ pending, label, children }: { pending: boolean; label: string; children: React.ReactNode }) {
  return (
    <span className="busy">
      <span className={pending ? "busy-hidden" : "text-swap"} aria-hidden={pending || undefined}>
        {children}
      </span>
      {pending && (
        <span className="busy-dots">
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span aria-hidden="true" />
          <span className="sr-only">{label}</span>
        </span>
      )}
    </span>
  );
}
