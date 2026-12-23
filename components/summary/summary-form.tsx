"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { showToast } from "@/components/ui/toast";
import type { FormState } from "@/lib/auth/form-state";
import { saveSummarySetting, sendTestSummary } from "@/lib/summary/actions";
import { SEND_TIMES } from "@/supabase/functions/_shared/summary-email";

type Setting = { enabled: boolean; sendAt: string };

/** Saves as soon as something changes; there is no Save button to forget. */
export function SummaryForm({ initial, email }: { initial: Setting; email: string }) {
  const [saved, setSaved] = useState(initial);
  const [setting, setSetting] = useOptimistic(saved);
  const [result, setResult] = useState<FormState | null>(null);
  const [saving, startSaving] = useTransition();
  const [sending, startSending] = useTransition();

  function save(next: Setting) {
    startSaving(async () => {
      setSetting(next);
      const answer = await saveSummarySetting(next).catch((error): FormState => {
        unstable_rethrow(error); // Signed out: go to sign in.
        return { status: "error", message: "We couldn't save that. Check your connection and try again." };
      });
      if (answer.status === "success") setSaved(next);
      setResult(answer);
    });
  }

  function sendTest() {
    startSending(async () => {
      const answer = await sendTestSummary().catch((error): FormState => {
        unstable_rethrow(error);
        return { status: "error" };
      });
      showToast(answer.message ?? "We couldn't send the test. Check your connection and try again.");
    });
  }

  return (
    <>
      <div className="rounded-card bg-soft py-1">
        <button
          type="button"
          role="switch"
          aria-checked={setting.enabled}
          onClick={() => save({ ...setting, enabled: !setting.enabled })}
          className="flex min-h-16 w-full items-center justify-between gap-3 rounded-card px-4 py-2 text-left whitespace-normal"
        >
          <span className="min-w-0">
            <span className="block font-semibold">Email me each morning</span>
            <span className="small block text-ink-2 wrap-anywhere">To {email}</span>
          </span>
          <span aria-hidden="true" className="relative h-[30px] w-[50px] shrink-0 overflow-hidden rounded-full bg-line-strong">
            <span className={`absolute inset-0 bg-accent-500 transition-opacity duration-200 ${setting.enabled ? "opacity-100" : "opacity-0"}`} />
            <span className={`absolute top-[3px] left-[3px] size-6 rounded-full bg-white shadow-sm transition-transform duration-200 ${setting.enabled ? "translate-x-5" : ""}`} />
          </span>
        </button>
        {setting.enabled && (
          <label className="flex min-h-[60px] items-center justify-between gap-3 px-4 font-semibold">
            Send it at
            <select value={setting.sendAt} onChange={(event) => save({ ...setting, sendAt: event.target.value })} className="field num w-auto font-bold">
              {SEND_TIMES.map(({ value, label }) => (
                <option key={value} value={value}>
                  {label}
                </option>
              ))}
            </select>
          </label>
        )}
        <div className="flex min-h-[60px] items-center justify-between gap-3 px-4 py-2 text-ink-3">
          <span>
            <span className="block font-semibold">Phone alerts</span>
            <span className="small block">A buzz on your phone at the same time</span>
          </span>
          <span className="shrink-0 rounded-lg bg-line px-2 py-1 font-small text-xs font-extrabold text-ink-2">Coming soon</span>
        </div>
      </div>
      <div className="-mt-1.5 min-h-5 text-sm font-semibold">
        <p role="status" className="num text-accent-700">
          {saving ? "Saving…" : result?.status === "success" && result.message}
        </p>
        {!saving && result?.status === "error" && (
          <p role="alert" className="text-warn-600">
            {result.message}
          </p>
        )}
      </div>
      {!setting.enabled && <p className="-mt-2 text-[15px] text-ink-2">You won&apos;t get a summary. Your Today list still works as usual.</p>}
      <Link href="/more/summary/email" className="btn btn-main">
        See tomorrow&apos;s email
      </Link>
      <button type="button" onClick={sendTest} disabled={sending} className="btn btn-text">
        {sending ? "Sending…" : "Send me a test now"}
      </button>
    </>
  );
}
