import { SubmitButton } from "@/components/ui/submit-button";

/** The Save button of a page with no menu: always under the thumb, with a line above saying what will happen. */
export function SaveBar({ pending, submitLabel, children }: { pending: boolean; submitLabel: string; children?: React.ReactNode }) {
  return (
    <div className="sticky bottom-0 z-10 -mx-4 bg-page px-4 pt-3 pb-[max(16px,env(safe-area-inset-bottom))] sm:-mx-6 sm:px-6">
      {children && <p className="look-body num pb-2.5 text-center text-ink-2 wrap-anywhere">{children}</p>}
      <SubmitButton pending={pending} pendingLabel="Saving…">
        {submitLabel}
      </SubmitButton>
    </div>
  );
}
