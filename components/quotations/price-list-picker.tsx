"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useState, useTransition } from "react";
import { Sheet } from "@/components/ui/sheet";
import { SheetRow } from "@/components/ui/sheet-row";
import { showToast } from "@/components/ui/toast";
import { initialFormState } from "@/lib/auth/form-state";
import { formatMoney } from "@/lib/format/money";
import type { PriceItem } from "@/lib/price-list/queries";
import { saveItem } from "@/lib/quotations/actions";
import { quoteLineFor } from "@/lib/validation/price-item";

type PickerProps = { quotationId: string; items: PriceItem[]; currency: string; canMakeList: boolean };

/** "Add from price list": one tap puts a saved product or service on the quotation, priced. */
export function PriceListPicker({ quotationId, items, currency, canMakeList }: PickerProps) {
  const [open, setOpen] = useState(false);
  const [search, setSearch] = useState("");
  const [problem, setProblem] = useState<string | null>(null);
  const [pending, startTransition] = useTransition();

  if (items.length === 0) {
    return canMakeList ? (
      <p className="look-body text-ink-2">
        Sell the same things often?{" "}
        <Link href="/more/prices" className="link inline-flex min-h-11 items-center">
          Make a price list
        </Link>
      </p>
    ) : null;
  }

  const words = search.trim().toLowerCase();
  const shown = words ? items.filter((item) => `${item.name} ${item.note ?? ""}`.toLowerCase().includes(words)) : items;

  function add(item: PriceItem) {
    setProblem(null);
    const form = new FormData();
    form.set("quotationId", quotationId);
    form.set("description", quoteLineFor(item));
    form.set("quantity", "1");
    form.set("unitPrice", item.unit_price);
    startTransition(async () => {
      try {
        const result = await saveItem(initialFormState, form);
        if (result.status === "error") return setProblem(result.message ?? "We couldn't add that. Please try again.");
        showToast(`${item.name} added.`);
        setOpen(false);
        setSearch("");
      } catch (error) {
        unstable_rethrow(error); // Signed out: go to sign in.
        setProblem("We couldn't add that. Check your connection and try again.");
      }
    });
  }

  return (
    <>
      <button type="button" onClick={() => setOpen(true)} className="pill pill-wide w-full">
        Add from price list
      </button>
      {open && (
        <Sheet label="Add from price list" onClose={() => setOpen(false)}>
          <div className="flex items-center justify-between gap-3 pb-2">
            <h2 className="look-title">Add from price list</h2>
            <button type="button" onClick={() => setOpen(false)} className="min-h-11 text-ink-2">
              Cancel
            </button>
          </div>
          {items.length > 6 && (
            <div className="pb-2">
              <label htmlFor="price-search" className="sr-only">
                Search your price list
              </label>
              <input id="price-search" type="search" value={search} onChange={(event) => setSearch(event.target.value)} placeholder="Search your price list" autoComplete="off" className="field" />
            </div>
          )}
          {problem && (
            <p role="alert" className="pb-2 text-sm font-semibold text-clay-900">
              {problem}
            </p>
          )}
          <div className="-mx-3 flex flex-col gap-0.5">
            {shown.map((item) => (
              <SheetRow key={item.id} title={item.name} note={[formatMoney(item.unit_price, currency), item.note].filter(Boolean).join(" · ")} disabled={pending} onClick={() => add(item)} />
            ))}
            {shown.length === 0 && <p className="look-body px-3 py-4 text-ink-2">Nothing in your price list matches “{search.trim()}”.</p>}
          </div>
          <p className="small px-0 pt-3 text-ink-2">You can change the price or how many after adding it.</p>
        </Sheet>
      )}
    </>
  );
}
