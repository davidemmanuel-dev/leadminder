"use client";

import { useActionState, useEffect, useState } from "react";
import { useDraft } from "@/components/drafts";
import { ChoiceField } from "@/components/ui/choice-field";
import { DateField } from "@/components/ui/date-field";
import { Field } from "@/components/ui/field";
import { FormAlert } from "@/components/ui/form-alert";
import { SubmitButton } from "@/components/ui/submit-button";
import { TextareaField } from "@/components/ui/textarea-field";
import { showToast } from "@/components/ui/toast";
import { initialFormState, type FormState } from "@/lib/auth/form-state";
import { currencySymbol } from "@/lib/format/money";
import type { Quotation, QuotationItem } from "@/lib/quotations/queries";
import { saveItem, saveQuotation } from "@/lib/quotations/actions";
import { plainNumber } from "@/lib/validation/quotation";


function useToastOn(state: FormState) {
  useEffect(() => {
    if (state.status === "success" && state.message) showToast(state.message);
  }, [state]);
}

/** Adds an item, or changes one. The database works out its total. */
export function ItemForm({ quotationId, currency, item, onDone }: { quotationId: string; currency: string; item?: QuotationItem; onDone?: () => void }) {
  const [state, formAction, pending] = useActionState(saveItem, initialFormState);
  const draft = useDraft(item ? `item-${item.id}` : "new-item", state.status === "success" ? state : undefined);
  const errors = state.fieldErrors ?? {};
  // A fresh form after each item added.
  const [round, setRound] = useState(0);
  useToastOn(state);
  useEffect(() => {
    if (state.status !== "success") return;
    if (onDone) onDone();
    // eslint-disable-next-line react-hooks/set-state-in-effect -- start an empty form for the next item
    else setRound((r) => r + 1);
  }, [state, onDone]);

  const value = (name: string, saved?: string) => (state.status === "error" ? state.values?.[name] : undefined) ?? saved ?? "";
  const prefix = item ? `item-${item.id}-` : "new-item-";
  return (
    <form key={round} ref={draft} action={formAction} className="space-y-4" noValidate>
      <input type="hidden" name="quotationId" value={quotationId} />
      {item && <input type="hidden" name="itemId" value={item.id} />}
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field id={`${prefix}description`} name="description" label="What is it?" maxLength={500} defaultValue={value("description", item?.description)} error={errors.description} />
      <div className="grid grid-cols-[1fr_2fr] gap-3">
        <Field id={`${prefix}quantity`} name="quantity" label="How many" inputMode="decimal" defaultValue={value("quantity", item ? plainNumber(item.quantity) : "1")} error={errors.quantity} />
        <Field
          id={`${prefix}unitPrice`}
          name="unitPrice"
          label={`Price each (${currencySymbol(currency)})`}
          inputMode="decimal"
          className="num"
          defaultValue={value("unitPrice", item ? plainNumber(item.unit_price) : undefined)}
          error={errors.unitPrice}
        />
      </div>
      <SubmitButton pending={pending} pendingLabel="Saving…" variant={item ? "primary" : "secondary"}>
        {item ? "Save item" : "Add item"}
      </SubmitButton>
    </form>
  );
}

const DISCOUNTS = [
  { value: "none", label: "No discount" },
  { value: "amount", label: "An amount" },
  { value: "percent", label: "A percentage" },
] as const;

/** Title, valid until, discount, tax and notes. */
export function DetailsForm({ quotation, today }: { quotation: Quotation; today: string }) {
  const [state, formAction, pending] = useActionState(saveQuotation, initialFormState);
  const draft = useDraft("quotation", state.status === "success" ? state : undefined);
  const errors = state.fieldErrors ?? {};
  const [discount, setDiscount] = useState<string>(quotation.discount_type ?? "none");
  useToastOn(state);
  const value = (name: string, saved: string | null) => (state.status === "error" ? state.values?.[name] : undefined) ?? saved ?? "";

  return (
    <form ref={draft} action={formAction} className="space-y-5" noValidate>
      <input type="hidden" name="quotationId" value={quotation.id} />
      {state.status === "error" && state.message && <FormAlert tone="error">{state.message}</FormAlert>}
      <Field name="title" label="Title" maxLength={200} defaultValue={value("title", quotation.title)} error={errors.title} />
      <DateField
        name="validUntil"
        label="Valid until (optional)"
        today={today}
        quick={[
          { days: 14, label: "2 weeks" },
          { days: 30, label: "30 days" },
        ]}
        defaultValue={value("validUntil", quotation.valid_until)}
        error={errors.validUntil}
      />
      <ChoiceField name="discountType" label="Discount" options={DISCOUNTS} defaultValue={value("discountType", quotation.discount_type ?? "none")} onChoose={setDiscount} error={errors.discountType} />
      {discount !== "none" && (
        <Field
          name="discountValue"
          label={discount === "percent" ? "Discount (%)" : `Discount (${currencySymbol(quotation.currency)})`}
          inputMode="decimal"
          className="num"
          defaultValue={value("discountValue", quotation.discount_type === discount ? plainNumber(quotation.discount_value) : "")}
          error={errors.discountValue}
        />
      )}
      <div className="grid grid-cols-[2fr_1fr] gap-3">
        <Field name="taxName" label="Tax name" maxLength={40} defaultValue={value("taxName", quotation.tax_name)} error={errors.taxName} />
        <Field name="taxRate" label="Rate (%)" inputMode="decimal" className="num" defaultValue={value("taxRate", plainNumber(quotation.tax_rate))} hint="0 for none" error={errors.taxRate} />
      </div>
      <TextareaField name="notes" label="Notes for the client (optional)" rows={3} maxLength={2000} defaultValue={value("notes", quotation.notes)} hint="Payment terms, what's included, how long it takes…" error={errors.notes} />
      <SubmitButton pending={pending} pendingLabel="Saving…">
        Save details
      </SubmitButton>
    </form>
  );
}

/** One item: what it is and its total; Edit opens its form in place. */
export function ItemRow({ item, quotationId, currency, locked, money, children }: { item: QuotationItem; quotationId: string; currency: string; locked: boolean; money: { each: string; total: string }; children?: React.ReactNode }) {
  const [editing, setEditing] = useState(false);
  return (
    <li className="border-b border-line py-3 last:border-b-0">
      {editing ? (
        <div className="space-y-2">
          <ItemForm quotationId={quotationId} currency={currency} item={item} onDone={() => setEditing(false)} />
          <button type="button" className="btn btn-plain w-full" onClick={() => setEditing(false)}>
            Cancel
          </button>
        </div>
      ) : (
        <div className="flex items-start gap-3">
          <div className="min-w-0 flex-1">
            <p className="look-name wrap-anywhere">{item.description}</p>
            <p className="small num text-ink-2">
              {plainNumber(item.quantity)} × {money.each}
            </p>
          </div>
          <p className="look-name num shrink-0 text-right">{money.total}</p>
        </div>
      )}
      {!locked && !editing && (
        <div className="flex gap-2 pt-2">
          <button type="button" className="pill" onClick={() => setEditing(true)}>
            Edit
          </button>
          {children}
        </div>
      )}
    </li>
  );
}
