"use client";

import Link from "next/link";
import { useState, useTransition } from "react";
import { FormAlert } from "@/components/ui/form-alert";
import { getPayLink } from "@/lib/quotations/pay-actions";
import { Busy } from "@/components/ui/busy";

type Props = { quotationId: string; clientName: string; total: string; whatsApp: string | null; hasPayout: boolean; existing: string | null; paidOn: string | null };

/** The quotation's Pay now link: make it, copy it, or send it on WhatsApp. Or that it's paid. */
export function PayNow({ quotationId, clientName, total, whatsApp, hasPayout, existing, paidOn }: Props) {
  const [link, setLink] = useState(existing);
  const [error, setError] = useState<string | null>(null);
  const [copied, setCopied] = useState(false);
  const [pending, start] = useTransition();

  if (paidOn) {
    return (
      <p className="look-body">
        <strong className="font-extrabold">Paid</strong> on {paidOn}, through Pay now. The money goes to your bank account.
      </p>
    );
  }
  if (!hasPayout) {
    return (
      <p className="look-body text-ink-2">
        Add your bank account to send a Pay now link. <Link href="/more/payouts" className="font-semibold text-ink underline">Add bank account</Link>
      </p>
    );
  }
  const message = link ? `Hello ${clientName.split(/\s+/)[0]}, here is your quotation for ${total}. You can pay securely here: ${link}` : "";
  const send = link && whatsApp ? `${whatsApp}?text=${encodeURIComponent(message)}` : link ? `https://wa.me/?text=${encodeURIComponent(message)}` : null;

  return (
    <div className="space-y-3">
      {error && <FormAlert tone="error">{error}</FormAlert>}
      {link ? (
        <>
          <label htmlFor="pay-link" className="sr-only">
            Pay now link
          </label>
          <input id="pay-link" readOnly value={link} className="field num" onFocus={(event) => event.currentTarget.select()} />
          <div className="flex flex-wrap gap-2">
            {send && (
              <a href={send} target="_blank" rel="noopener noreferrer" className="pill pill-main">
                Send on WhatsApp
              </a>
            )}
            <button
              type="button"
              className="pill"
              onClick={async () => {
                try {
                  await navigator.clipboard.writeText(link);
                  setCopied(true);
                } catch {
                  setCopied(false);
                }
              }}
            >
              {copied ? "Copied" : "Copy link"}
            </button>
          </div>
          <p className="small text-ink-2">When {clientName.split(/\s+/)[0]} pays, this quotation shows Paid and its deal moves to Won by itself.</p>
        </>
      ) : (
        <button
          type="button"
          disabled={pending}
          className="pill pill-main"
          onClick={() =>
            start(async () => {
              const result = await getPayLink(quotationId);
              if (result.status === "error") setError(result.message ?? "Something went wrong.");
              else setLink(result.values?.link ?? null);
            })
          }
        >
          <Busy pending={pending} label="Making the link…">Get Pay now link</Busy>
        </button>
      )}
    </div>
  );
}
