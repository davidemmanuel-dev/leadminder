"use client";

import { useActionState, useEffect, useState } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { showToast } from "@/components/ui/toast";
import { initialFormState } from "@/lib/auth/form-state";
import { saveClientForm } from "@/lib/client-form/actions";
import type { ClientForm } from "@/lib/client-form/queries";
import { Busy } from "@/components/ui/busy";

type Props = { form: ClientForm | null; suggested: string; site: string; link: string | null; qr: string | null; canEdit: boolean };

/** Make and change the client form, and share its link. */
export function FormSettings({ form, suggested, site, link, qr, canEdit }: Props) {
  const [state, action, pending] = useActionState(saveClientForm, initialFormState);
  const [copied, setCopied] = useState(false);
  const errors = state.fieldErrors ?? {};
  const value = (name: string, fallback: string) => state.values?.[name] ?? fallback;
  const checked = (name: string, fallback: boolean) => (state.values?.[name] !== undefined ? state.values[name] === "on" : fallback);

  useEffect(() => {
    if (state.status === "success" && state.message) showToast(state.message);
  }, [state]);

  async function copy() {
    if (!link) return;
    try {
      await navigator.clipboard.writeText(link);
      setCopied(true);
    } catch {
      setCopied(false);
    }
  }

  return (
    <div className="space-y-6">
      {link && (
        <section aria-labelledby="share" className="rounded-[20px] border border-line bg-surface p-5">
          <h2 id="share" className="look-name">Share your link</h2>
          <p className="look-body pt-1 text-ink-2">Put it in your Instagram bio, WhatsApp status or business card. {form?.enabled ? "" : "It's switched off, so people can't send it yet."}</p>
          <div className="mt-4 flex flex-col gap-4 sm:flex-row sm:items-center">
            {qr && <div className="size-36 shrink-0 rounded-[12px] bg-white p-2" role="img" aria-label="QR code for your form link" dangerouslySetInnerHTML={{ __html: qr }} />}
            <div className="flex min-w-0 flex-1 flex-col gap-2">
              <label htmlFor="form-link" className="sr-only">
                Your form link
              </label>
              <input id="form-link" readOnly value={link} className="field num" onFocus={(event) => event.currentTarget.select()} />
              <div className="flex flex-wrap gap-2">
                <button type="button" onClick={copy} className="pill pill-main">
                  {copied ? "Copied" : "Copy link"}
                </button>
                <a href={link} target="_blank" rel="noopener noreferrer" className="pill">
                  Open it
                </a>
              </div>
            </div>
          </div>
        </section>
      )}

      {canEdit ? (
        <form action={action} className="space-y-5 rounded-[20px] border border-line bg-surface p-5" noValidate>
          <h2 className="look-name">{form ? "Change your form" : "Make your form"}</h2>
          {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
          <div>
            <label htmlFor="slug" className="field-label">
              Link name
            </label>
            <div className="flex items-center gap-1.5">
              <span className="num shrink-0 text-ink-2">{site}/f/</span>
              <input
                id="slug"
                name="slug"
                required
                maxLength={40}
                autoComplete="off"
                defaultValue={value("slug", form?.slug ?? suggested)}
                aria-invalid={errors.slug ? true : undefined}
                aria-describedby={errors.slug ? "slug-error" : "slug-hint"}
                className="field num min-w-0"
              />
            </div>
            {errors.slug ? (
              <p id="slug-error" className="mt-1.5 text-sm font-semibold text-clay-900">
                {errors.slug}
              </p>
            ) : (
              <p id="slug-hint" className="small mt-1.5 text-ink-2">
                Small letters, numbers and dashes.
              </p>
            )}
          </div>
          <div>
            <label htmlFor="intro" className="field-label">
              A line at the top (optional)
            </label>
            <textarea id="intro" name="intro" rows={2} maxLength={300} placeholder="Leave your details and we'll get in touch." defaultValue={value("intro", form?.intro ?? "")} aria-invalid={errors.intro ? true : undefined} className="field" />
            {errors.intro && <p className="mt-1.5 text-sm font-semibold text-clay-900">{errors.intro}</p>}
          </div>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="askEmail" defaultChecked={checked("askEmail", form?.ask_email ?? false)} className="size-5" style={{ accentColor: "var(--green-700)" }} />
            <span>Also ask for their email</span>
          </label>
          <label className="flex items-center gap-3">
            <input type="checkbox" name="enabled" defaultChecked={checked("enabled", form?.enabled ?? true)} className="size-5" style={{ accentColor: "var(--green-700)" }} />
            <span>The form is on (people can send it)</span>
          </label>
          <button type="submit" disabled={pending} className="btn btn-main">
            <Busy pending={pending} label="Saving…">{form ? "Save" : "Make my form"}</Busy>
          </button>
        </form>
      ) : (
        !form && <p className="look-body text-ink-2">The owner or an admin can make the client form.</p>
      )}
    </div>
  );
}
