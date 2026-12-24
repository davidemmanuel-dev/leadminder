"use client";

import { useActionState, useEffect, useState } from "react";
import { useDraft } from "@/components/drafts";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SelectField } from "@/components/ui/select-field";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextareaField } from "@/components/ui/textarea-field";
import { showToast } from "@/components/ui/toast";
import { initialFormState } from "@/lib/auth/form-state";
import { initials } from "@/lib/format/name";
import { CURRENCY_OPTIONS, LOGO_MAX_BYTES, LOGO_TYPES } from "@/lib/validation/workspace";
import type { Business } from "@/lib/workspace/business";
import { removeLogo, saveBusiness, uploadLogo } from "@/lib/workspace/business-actions";

const currencyOptions = CURRENCY_OPTIONS.map((c) => ({ value: c.code, label: c.label }));

/** Name, contact details, address, currency and time zone. Owners and admins only. */
export function BusinessForm({ business, timeZones }: { business: Business; timeZones: string[] }) {
  const [state, formAction, pending] = useActionState(saveBusiness, initialFormState);
  const draft = useDraft("business", state.status === "success" ? state : undefined);
  const errors = state.fieldErrors ?? {};
  const value = (name: keyof Business) => state.values?.[name] ?? business[name] ?? "";
  const zones = timeZones.map((zone) => ({ value: zone, label: zone.replaceAll("_", " ") }));

  useEffect(() => {
    if (state.status === "success" && state.message) showToast(state.message);
  }, [state]);

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field name="name" label="Business name" autoComplete="organization" required maxLength={100} defaultValue={value("name")} error={errors.name} />
      <Field name="phone" label="Phone (optional)" type="tel" autoComplete="tel" maxLength={40} defaultValue={value("phone")} error={errors.phone} />
      <Field name="email" label="Email (optional)" type="email" autoComplete="email" maxLength={254} defaultValue={value("email")} error={errors.email} />
      <TextareaField name="address" label="Address (optional)" rows={3} maxLength={300} autoComplete="street-address" defaultValue={value("address")} error={errors.address} />
      <SelectField
        name="currency"
        label="Currency"
        options={currencyOptions}
        defaultValue={value("currency")}
        hint="For new deals. Deals you already have keep their own currency."
        error={errors.currency}
      />
      <SelectField name="timezone" label="Time zone" options={zones} defaultValue={value("timezone")} hint="Decides when follow-ups are due." error={errors.timezone} />
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save details
      </SubmitButton>
    </form>
  );
}

/** The logo, or the initials when there is none. Owners and admins can change it. */
export function LogoForm({ name, logo, canEdit }: { name: string; logo: string | null; canEdit: boolean }) {
  const [uploaded, upload, uploading] = useActionState(uploadLogo, initialFormState);
  const [removed, remove, removing] = useActionState(removeLogo, initialFormState);
  // A picture chosen since the last save or removal; a new result puts the saved logo back.
  const [picked, setPicked] = useState<{ url: string; problem?: string; since: unknown[] } | null>(null);
  const chosen = picked && picked.since[0] === uploaded && picked.since[1] === removed ? picked : null;
  const result = [uploaded, removed].find((r) => r.status !== "idle");

  useEffect(() => {
    for (const r of [uploaded, removed]) if (r.status === "success" && r.message) showToast(r.message);
  }, [uploaded, removed]);

  function choose(file: File | undefined) {
    if (!file) return setPicked(null);
    const problem = !(file.type in LOGO_TYPES) ? "Use a PNG, JPG or WebP picture." : file.size > LOGO_MAX_BYTES ? "That picture is too big. Use one under 1 MB." : undefined;
    setPicked({ url: URL.createObjectURL(file), problem, since: [uploaded, removed] });
  }

  const shown = chosen?.url ?? logo;
  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-4">
        <span className="flex size-20 shrink-0 items-center justify-center overflow-hidden rounded-[18px] border border-line bg-surface">
          {shown ? (
            // eslint-disable-next-line @next/next/no-img-element -- a short-lived private link, not a static image
            <img key={shown} src={shown} alt={`${name} logo`} className="swap-in size-full object-contain" />
          ) : (
            <span aria-hidden="true" className="flex size-full items-center justify-center bg-badge text-2xl font-black text-on-badge">
              {initials(name)}
            </span>
          )}
        </span>
        <p className="look-body text-ink-2">{canEdit ? "A square PNG, JPG or WebP under 1 MB looks best." : shown ? "Your business logo." : "No logo yet."}</p>
      </div>
      {(chosen?.problem || result?.status === "error") && <FormAlert tone="error">{chosen?.problem ?? result?.message}</FormAlert>}
      {canEdit && (
        <div className="flex flex-wrap gap-2">
          <form action={upload} className="contents">
            <label className="pill cursor-pointer">
              <input
                type="file"
                name="logo"
                accept="image/png,image/jpeg,image/webp"
                className="sr-only"
                onChange={(event) => choose(event.target.files?.[0])}
              />
              {logo ? "Choose another picture" : "Choose a picture"}
            </label>
            {chosen && !chosen.problem && (
              <button type="submit" disabled={uploading} className="pill pill-main">
                <span key={uploading ? "pending" : "ready"} className={`text-swap ${uploading ? "shimmer-text" : ""}`}>
                  {uploading ? "Saving…" : "Save logo"}
                </span>
              </button>
            )}
          </form>
          {logo && !chosen && (
            <form action={remove}>
              <button type="submit" disabled={removing} className="pill">
                {removing ? "Removing…" : "Remove logo"}
              </button>
            </form>
          )}
        </div>
      )}
    </div>
  );
}
