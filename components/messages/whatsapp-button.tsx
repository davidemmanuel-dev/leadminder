"use client";

import Link from "next/link";
import { unstable_rethrow } from "next/navigation";
import { useId, useState } from "react";
import { Icon } from "@/components/ui/icon";
import { Sheet } from "@/components/ui/sheet";
import { showToast } from "@/components/ui/toast";
import { whatsAppLink } from "@/lib/contacts/links";
import { formatPhone } from "@/lib/format/phone";
import { firstName } from "@/lib/format/name";
import { logWhatsApp } from "@/lib/messages/actions";
import type { MessageTemplate } from "@/lib/messages/queries";
import { fillMessage } from "@/lib/validation/message";

type WhatsAppButtonProps = {
  contact: { id: string; full_name: string; phone: string | null };
  messages: MessageTemplate[];
  /** The business's country code, for numbers saved like 0803... */
  callingCode?: string;
  /** Offers the way to the client's page, from lists. */
  pageLink?: boolean;
  /** Bigger, for the client's page. */
  wide?: boolean;
};

/** Opens a sheet to pick or write a message, then hands it to WhatsApp. */
export function WhatsAppButton({ contact, messages, callingCode, pageLink = false, wide = false }: WhatsAppButtonProps) {
  const [open, setOpen] = useState(false);
  return (
    <>
      <button
        type="button"
        onClick={() => setOpen(true)}
        aria-label={`WhatsApp ${contact.full_name}`}
        className={`pill pill-main ${wide ? "pill-wide" : ""}`}
      >
        <Icon name="whatsapp" className="size-4" />
        WhatsApp
      </button>
      {open && <WhatsAppSheet contact={contact} messages={messages} callingCode={callingCode} pageLink={pageLink} onClose={() => setOpen(false)} />}
    </>
  );
}

function WhatsAppSheet({ contact, messages, callingCode, pageLink, onClose }: Omit<WhatsAppButtonProps, "wide"> & { onClose: () => void }) {
  const first = firstName(contact.full_name);
  const id = useId();
  const [draft, setDraft] = useState<{ title: string | null; text: string } | null>(null);
  const link = contact.phone ? whatsAppLink(contact.phone, callingCode, draft?.text.trim()) : null;
  const ready = Boolean(link && draft?.text.trim());

  function opened() {
    // WhatsApp must still open if this fails, so it only affects the history.
    logWhatsApp(contact.id, draft?.title ?? null).catch((error) => {
      unstable_rethrow(error); // Signed out: go to sign in.
      showToast("WhatsApp opened, but we couldn't add it to the history.");
    });
    showToast("Opening WhatsApp with your message. Press send there.");
    onClose();
  }

  return (
    <Sheet label={`WhatsApp ${first}`} onClose={onClose}>
      <div className="flex flex-col gap-3">
        <div className="flex items-center justify-between gap-3">
          <div className="min-w-0">
            <h2 className="look-title wrap-anywhere">WhatsApp {first}</h2>
            {contact.phone && <p className="small num text-ink-2">{formatPhone(contact.phone)}</p>}
          </div>
          <button type="button" onClick={onClose} className="min-h-11 px-1 font-semibold text-ink-2">
            Cancel
          </button>
        </div>

        {!link && (
          <div role="alert" className="rounded-[14px] bg-clay-100 px-4 py-3.5 text-[15px]">
            <strong className="text-clay-900">{contact.phone ? "This number won't work on WhatsApp." : "No WhatsApp number yet."}</strong>{" "}
            {contact.phone ? `Check ${first}'s number, and start it with the country code, like +234.` : `Add ${first}'s number first, then come back here.`}{" "}
            <Link href={`/contacts/${contact.id}/edit`} className="link underline underline-offset-4">
              {contact.phone ? "Change the number" : "Add the number"}
            </Link>
          </div>
        )}

        {draft === null ? (
          <>
            <p className="text-[15px] text-ink-2">
              {messages.length > 0 ? "Pick a message. You can change it before sending." : "No ready-made messages yet. You can set some up in More."}
            </p>
            {messages.map((message) => {
              const text = fillMessage(message.body, contact.full_name);
              return (
                <button
                  key={message.id}
                  type="button"
                  onClick={() => setDraft({ title: message.title, text })}
                  className="press rounded-[14px] bg-soft px-4 py-3.5 text-left whitespace-normal"
                >
                  <span className="block text-[15px] font-bold wrap-anywhere">{message.title}</span>
                  <span className="mt-1 line-clamp-2 text-sm text-ink-2 wrap-anywhere">{text}</span>
                </button>
              );
            })}
            <button
              type="button"
              onClick={() => setDraft({ title: null, text: `Hello ${first}, ` })}
              className="press min-h-12 rounded-[14px] border-[1.5px] border-dashed border-line-strong text-[15px] font-bold"
            >
              Write my own message
            </button>
          </>
        ) : (
          <>
            <label htmlFor={`${id}-text`} className="text-sm font-bold">
              Your message to {first}
            </label>
            <textarea
              id={`${id}-text`}
              rows={6}
              maxLength={2000}
              value={draft.text}
              onChange={(event) => setDraft({ ...draft, text: event.target.value })}
              className="field resize-none leading-snug"
            />
            <p className="small -mt-1 text-ink-2">WhatsApp opens with this typed in. You press send there.</p>
            {ready && link ? (
              <a href={link} target="_blank" rel="noopener noreferrer" onClick={opened} className="pill pill-main pill-big">
                <Icon name="whatsapp" />
                Open WhatsApp
              </a>
            ) : (
              <button type="button" disabled className="pill pill-main pill-big">
                <Icon name="whatsapp" />
                Open WhatsApp
              </button>
            )}
            <button type="button" onClick={() => setDraft(null)} className="btn btn-text">
              Choose a different message
            </button>
          </>
        )}
        {pageLink && (
          <Link href={`/contacts/${contact.id}`} className="link flex min-h-11 items-center self-center text-[15px] wrap-anywhere">
            Open {first}&apos;s page
          </Link>
        )}
      </div>
    </Sheet>
  );
}
