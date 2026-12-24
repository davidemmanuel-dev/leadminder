import { Mail, MessageCircle, Phone } from "lucide-react";
import { buttonClasses } from "@/components/ui/button";
import { IconAnchor } from "@/components/ui/icon-button";
import { callingCodeForCurrency, mailtoLink, telLink, whatsAppLink } from "@/lib/contacts/links";

type ContactLinksProps = {
  name: string;
  phone: string | null;
  email: string | null;
  currency: string;
  /** "sm": round icon buttons for list rows. "md": labelled buttons for the contact's page. */
  size?: "sm" | "md";
};

/** Call, WhatsApp and email buttons for a contact. Only shows what the contact's details allow. */
export function ContactLinks({ name, phone, email, currency, size = "sm" }: ContactLinksProps) {
  const whatsApp = phone ? whatsAppLink(phone, callingCodeForCurrency(currency)) : null;
  if (!phone && !email) return null;

  const links = [
    phone && { href: telLink(phone), label: `Call ${name}`, text: "Call", icon: Phone, external: false },
    whatsApp && { href: whatsApp, label: `WhatsApp ${name}`, text: "WhatsApp", icon: MessageCircle, external: true },
    email && { href: mailtoLink(email), label: `Email ${name}`, text: "Email", icon: Mail, external: false },
  ].filter((l) => !!l);

  return (
    <div className="flex flex-wrap gap-2">
      {links.map(({ href, label, text, icon: Icon, external }) => {
        const target = external ? { target: "_blank", rel: "noopener noreferrer" } : {};
        return size === "sm" ? (
          <IconAnchor key={text} href={href} label={label} icon={<Icon className="size-4" aria-hidden="true" />} {...target} />
        ) : (
          <a key={text} href={href} aria-label={label} className={buttonClasses("secondary", "sm")} {...target}>
            <Icon className="size-4" aria-hidden="true" />
            {text}
          </a>
        );
      })}
    </div>
  );
}
