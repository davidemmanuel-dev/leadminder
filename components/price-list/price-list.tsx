"use client";

import { WatchHow } from "@/components/help/watch-how";
import { unstable_rethrow } from "next/navigation";
import { useId, useState, useTransition } from "react";
import { forgetDraft, useDraft, useReopen } from "@/components/drafts";
import { MomentArt } from "@/components/follow-ups/moment-art";
import { Sheet } from "@/components/ui/sheet";
import { TitleTip } from "@/components/ui/title-tip";
import { showToast } from "@/components/ui/toast";
import { currencySymbol, formatMoney } from "@/lib/format/money";
import { TIPS } from "@/lib/help/tips";
import { deletePriceItem, savePriceItem } from "@/lib/price-list/actions";
import type { PriceItem } from "@/lib/price-list/queries";
import { priceItemSchema } from "@/lib/validation/price-item";
import { Busy } from "@/components/ui/busy";

type PriceListProps = { items: PriceItem[]; currency: string; businessName: string; canEdit: boolean };

/** Settings > Products and services: the list, and a sheet to add or change an item. */
export function PriceList({ items, currency, businessName, canEdit }: PriceListProps) {
  const [editing, setEditing] = useState<PriceItem | "new" | null>(null);
  useReopen("price-", (id) => setEditing(id === "new" ? "new" : (items.find((item) => item.id === id) ?? null)));
  function close() {
    forgetDraft();
    setEditing(null);
  }

  return (
    <>
      {items.length === 0 ? (
        <>
          <h1 className="sr-only">Products and services</h1>
          <section className="mx-auto flex max-w-[390px] flex-col items-center gap-3.5 px-2 text-center">
            <MomentArt />
            <h2 className="mt-1 look-headline text-balance">No prices yet</h2>
            <p className="look-body max-w-[300px] text-ink-2">
              {canEdit
                ? "Save what you sell once, with its price. Then add it to a quotation in one tap."
                : "Owners and admins can save what the business sells here, with prices."}
            </p>
            {canEdit && (
              <button type="button" onClick={() => setEditing("new")} className="pill pill-main pill-big mt-1.5 w-full">
                Add a product or service
              </button>
            )}
            <WatchHow />
          </section>
        </>
      ) : (
        <>
          <div className="flex min-h-11 items-center justify-between gap-3">
            <TitleTip title="Products and services" tip={TIPS.prices} />
            {canEdit && (
              <button type="button" onClick={() => setEditing("new")} className="pill pill-main">
                Add
              </button>
            )}
          </div>
          <p className="look-body pt-1.5 text-ink-2">
            {canEdit
              ? `Everyone at ${businessName} can add these to a quotation.`
              : "Add these to a quotation in one tap. Only owners and admins can change prices."}
          </p>
          <ul className="-mx-4 pt-3 sm:-mx-6">
            {items.map((item) => {
              const content = (
                <>
                  <span className="min-w-0 flex-1">
                    <span className="look-name block wrap-anywhere">{item.name}</span>
                    {item.note && <span className="look-body block text-ink-2 wrap-anywhere">{item.note}</span>}
                  </span>
                  <span className="look-name num shrink-0">{formatMoney(item.unit_price, currency)}</span>
                </>
              );
              const row = "flex w-full items-start gap-3 px-4 py-3 text-left whitespace-normal sm:px-6";
              return (
                <li key={item.id}>
                  {canEdit ? (
                    <button type="button" onClick={() => setEditing(item)} aria-label={`Change ${item.name}`} className={`${row} -outline-offset-2 hover:bg-green-50 sm:rounded-card`}>
                      {content}
                    </button>
                  ) : (
                    <div className={row}>{content}</div>
                  )}
                </li>
              );
            })}
          </ul>
        </>
      )}
      {editing && canEdit && <PriceEditor item={editing === "new" ? null : editing} currency={currency} businessName={businessName} onClose={close} />}
    </>
  );
}

type PriceEditorProps = { item: PriceItem | null; currency: string; businessName: string; onClose: () => void };

function PriceEditor({ item, currency, businessName, onClose }: PriceEditorProps) {
  const id = useId();
  const draft = useDraft(`price-${item?.id ?? "new"}`);
  const [name, setName] = useState(item?.name ?? "");
  const [price, setPrice] = useState(item ? item.unit_price.replace(/\.00$/, "") : "");
  const [note, setNote] = useState(item?.note ?? "");
  const [errors, setErrors] = useState<Record<string, string | undefined>>({});
  const [problem, setProblem] = useState<string | null>(null);
  const [confirming, setConfirming] = useState(false);
  const [pending, startTransition] = useTransition();

  function save() {
    setProblem(null);
    const input = { name, unitPrice: price, note };
    const checked = priceItemSchema.safeParse(input);
    if (!checked.success) {
      setErrors(Object.fromEntries(checked.error.issues.map((issue) => [String(issue.path[0]), issue.message])));
      return;
    }
    setErrors({});
    startTransition(async () => {
      try {
        const result = await savePriceItem(item?.id ?? null, input);
        if (result.status === "error") {
          setErrors(result.fieldErrors ?? {});
          return setProblem(result.message ?? null);
        }
        showToast(item ? "Price saved." : "Added to your price list.");
        onClose();
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setProblem("We couldn't save that. Check your connection and try again.");
      }
    });
  }

  function remove() {
    if (!item) return;
    startTransition(async () => {
      try {
        const result = await deletePriceItem(item.id);
        setConfirming(false);
        if (result.status === "error") return setProblem(result.message ?? null);
        showToast("Removed from your price list.");
        onClose();
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setConfirming(false);
        setProblem("We couldn't remove that. Check your connection and try again.");
      }
    });
  }

  const field = (key: string, label: string, input: React.ReactNode, hint?: string) => (
    <div>
      <label htmlFor={`${id}-${key}`} className="field-label">
        {label}
      </label>
      {input}
      {hint && !errors[key] && <p className="small mt-1.5 text-ink-2">{hint}</p>}
      {errors[key] && (
        <p id={`${id}-${key}-error`} className="mt-1.5 text-sm font-semibold text-clay-900">
          {errors[key]}
        </p>
      )}
    </div>
  );
  const described = (key: string) => (errors[key] ? { "aria-invalid": true, "aria-describedby": `${id}-${key}-error` } : {});

  return (
    <Sheet label={item ? "Change price" : "Add a product or service"} onClose={onClose}>
      <form
        ref={draft}
        onSubmit={(event) => {
          event.preventDefault();
          save();
        }}
        noValidate
        className="flex flex-col gap-4"
      >
        <div className="flex items-center justify-between gap-3">
          <h2 className="look-title">{item ? "Change price" : "Add a product or service"}</h2>
          <button type="button" onClick={onClose} className="min-h-11 text-ink-2">
            Cancel
          </button>
        </div>
        {field("name", "What is it?", <input id={`${id}-name`} name="name" value={name} onChange={(e) => setName(e.target.value)} maxLength={200} autoComplete="off" placeholder="e.g. Braids" className="field" {...described("name")} />)}
        {field(
          "unitPrice",
          `Price (${currencySymbol(currency)})`,
          <input id={`${id}-unitPrice`} name="unitPrice" value={price} onChange={(e) => setPrice(e.target.value)} inputMode="decimal" autoComplete="off" placeholder="15000" className="field num" {...described("unitPrice")} />,
          "You can still change the price on a single quotation.",
        )}
        {field(
          "note",
          "Details (optional)",
          <input id={`${id}-note`} name="note" value={note} onChange={(e) => setNote(e.target.value)} maxLength={300} autoComplete="off" placeholder="e.g. Waist length, hair included" className="field" {...described("note")} />,
          "Shown on the quotation after the name.",
        )}
        {item && (
          <button type="button" onClick={() => setConfirming(true)} className="btn btn-text -ml-3 self-start text-clay-900">
            Remove from price list
          </button>
        )}
        <div className="sticky bottom-0 flex flex-col gap-2 bg-surface py-2">
          {problem && (
            <p role="alert" className="text-sm font-semibold text-clay-900">
              {problem}
            </p>
          )}
          <button type="submit" disabled={pending} className="pill pill-main pill-big">
            <Busy pending={pending && !confirming} label="Saving…">Save</Busy>
          </button>
        </div>
      </form>
      {confirming && item && (
        <Sheet middle label="Remove item" onClose={() => setConfirming(false)}>
          <div className="flex flex-col gap-2">
            <p className="text-[19px] font-extrabold wrap-anywhere">Remove “{item.name}”?</p>
            <p className="mb-2 text-[15px] text-ink-2">It goes from the price list for everyone at {businessName}. Quotations you already made keep it.</p>
            <button type="button" onClick={remove} disabled={pending} className="btn btn-danger-main">
              <Busy pending={pending} label="Removing…">Remove</Busy>
            </button>
            <button type="button" data-safe onClick={() => setConfirming(false)} className="btn">
              Keep it
            </button>
          </div>
        </Sheet>
      )}
    </Sheet>
  );
}
