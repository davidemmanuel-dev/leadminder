import Link from "next/link";
import { SubmitButton } from "@/components/ui/submit-button";

type FormButtonsProps = { pending: boolean; submitLabel: string; cancelHref: string };

/** Save, and a quieter way out, at the end of a form. */
export function FormButtons({ pending, submitLabel, cancelHref }: FormButtonsProps) {
  return (
    <div className="flex flex-col gap-1 pt-2">
      <SubmitButton pending={pending} pendingLabel="Saving…">
        {submitLabel}
      </SubmitButton>
      <Link href={cancelHref} className="look-body flex min-h-12 items-center justify-center text-ink-2 hover:text-ink">
        Cancel
      </Link>
    </div>
  );
}
