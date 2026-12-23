import { callingCodeForCurrency, mailtoLink, telLink, whatsAppLink } from "@/lib/contacts/links";

type ContactLinksProps = {
  name: string;
  phone: string | null;
  email: string | null;
  currency: string;
  size?: "sm" | "md";
};

/** Call, WhatsApp and email buttons for a contact. Only shows what the contact's details allow. */
export function ContactLinks({ name, phone, email, currency, size = "sm" }: ContactLinksProps) {
  const whatsApp = phone ? whatsAppLink(phone, callingCodeForCurrency(currency)) : null;
  const pad = size === "sm" ? "min-h-11 px-3 text-sm" : "min-h-11 px-4";
  const style = `inline-flex items-center rounded-lg border border-line-strong font-medium text-ink hover:bg-line focus-visible:outline-2 focus-visible:outline-accent ${pad}`;

  if (!phone && !email) return null;
  return (
    <div className="flex flex-wrap gap-2">
      {phone && (
        <a href={telLink(phone)} className={style} aria-label={`Call ${name}`}>
          Call
        </a>
      )}
      {whatsApp && (
        <a href={whatsApp} target="_blank" rel="noopener noreferrer" className={style} aria-label={`WhatsApp ${name}`}>
          WhatsApp
        </a>
      )}
      {email && (
        <a href={mailtoLink(email)} className={style} aria-label={`Email ${name}`}>
          Email
        </a>
      )}
    </div>
  );
}
