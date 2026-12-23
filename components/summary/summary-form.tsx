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

  const row = "flex min-h-16 w-full items-center justify-between gap-3 py-2.5 text-left whitespace-normal";
  return (
    <>
      <div className="pt-3">
        <button type="button" role="switch" aria-checked={setting.enabled} onClick={() => save({ ...setting, enabled: !setting.enabled })} className={row}>
          <span className="min-w-0">
            <span className="look-name block">Email me each morning</span>
            <span className="look-body block text-ink-2 wrap-anywhere">To {email}</span>
          </span>
          <span aria-hidden="true" className="relative h-[30px] w-[50px] shrink-0 overflow-hidden rounded-full bg-ink-3">
            <span className={`absolute inset-0 bg-accent-500 transition-opacity duration-200 ${setting.enabled ? "opacity-100" : "opacity-0"}`} />
            <span className={`absolute top-[3px] left-[3px] size-6 rounded-full bg-page transition-transform duration-200 ${setting.enabled ? "translate-x-5" : ""}`} />
          </span>
        </button>
        {setting.enabled && (
          <label className={`${row} look-name`}>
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
        <div className={row}>
          <span>
            <span className="look-name block text-ink-2">Phone alerts</span>
            <span className="look-body block text-ink-2">A buzz on your phone at the same time</span>
          </span>
          <span className="small shrink-0 font-bold text-ink-2">Coming soon</span>
        </div>
      </div>
      <div className="look-body min-h-6 pt-1">
        <p role="status" className="num text-accent-700">
          {saving ? "Saving…" : result?.status === "success" && result.message}
        </p>
        {!saving && result?.status === "error" && (
          <p role="alert" className="text-warn-600">
            {result.message}
          </p>
        )}
      </div>
      {!setting.enabled && <p className="look-body pt-1 text-ink-2">You won&apos;t get a summary. Your Today list still works as usual.</p>}
      <div className="flex flex-col gap-2.5 pt-5">
        <Link href="/more/summary/email" className="pill pill-main pill-big">
          See tomorrow&apos;s email
        </Link>
        <button type="button" onClick={sendTest} disabled={sending} className="pill pill-big">
          {sending ? "Sending…" : "Send me a test now"}
        </button>
      </div>
    </>
  );
}
