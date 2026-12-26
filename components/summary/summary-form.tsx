"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useOptimistic, useState, useTransition } from "react";
import { Icon } from "@/components/ui/icon";
import { showToast } from "@/components/ui/toast";
import type { FormState } from "@/lib/auth/form-state";
import { saveSummarySetting, sendTestSummary } from "@/lib/summary/actions";
import { SEND_TIMES } from "@/supabase/functions/_shared/summary-email";
import { Busy } from "@/components/ui/busy";

type Setting = { enabled: boolean; sendAt: string };

/** Saves as soon as something changes; there is no Save button to forget. */
export function SummaryForm({ initial, email, preview }: { initial: Setting; email: string; preview: { subject: string; names: string[] } }) {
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
            <span className={`absolute inset-0 bg-green-500 transition-opacity duration-200 ${setting.enabled ? "opacity-100" : "opacity-0"}`} />
            <span className={`absolute top-[3px] left-[3px] size-6 rounded-full bg-page transition-transform duration-200 ${setting.enabled ? "translate-x-5" : ""}`} />
          </span>
        </button>
        {setting.enabled && (
          <label className={`${row} look-name`}>
            Send it at
            <select value={setting.sendAt} onChange={(event) => save({ ...setting, sendAt: event.target.value })} className="field num w-auto">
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
          <span className="label shrink-0">Coming soon</span>
        </div>
      </div>
      <div className="look-body min-h-6 pt-1">
        <p role="status" className="num text-green-900">
          <Busy pending={saving} label="Saving…">{result?.status === "success" && result.message}</Busy>
        </p>
        {!saving && result?.status === "error" && (
          <p role="alert" className="text-clay-900">
            {result.message}
          </p>
        )}
      </div>
      {!setting.enabled && <p className="look-body pt-1 text-ink-2">You won&apos;t get a summary. Your Today list still works as usual.</p>}
      <Link
        href="/more/summary/email"
        className="press mt-5 flex items-start gap-3 rounded-[20px] border-[1.5px] border-line-2 bg-surface p-4 hover:border-line-strong"
      >
        <span aria-hidden="true" className="flex size-[50px] shrink-0 items-center justify-center rounded-full bg-green-100 text-green-900">
          <Icon name="email" className="size-[22px]" />
        </span>
        <span className="min-w-0 flex-1">
          <span className="small block font-bold text-ink-2">Tomorrow&apos;s email</span>
          <span className="look-name num block">{preview.subject}</span>
          {preview.names.length > 0 && <span className="look-body line-clamp-2 text-ink-2 wrap-anywhere">{preview.names.slice(0, 6).join(", ")}</span>}
        </span>
        <Icon name="forward" className="size-[18px] self-center text-ink-3" />
      </Link>
      <div className="flex flex-col gap-2.5 pt-3">
        <button type="button" onClick={sendTest} disabled={sending} className="pill pill-big">
          <Busy pending={sending} label="Sending…">Send me a test now</Busy>
        </button>
      </div>
    </>
  );
}
