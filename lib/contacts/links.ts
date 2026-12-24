/**
 * Links for contacting someone: call, WhatsApp and email.
 *
 * WhatsApp needs the number in international form without "+" (wa.me/2348031234567).
 * Numbers saved in local form ("0803 123 4567") are converted using the
 * workspace's country calling code, worked out from its currency. If that is
 * not possible, no WhatsApp link is offered rather than a wrong one.
 */
const CALLING_CODE_BY_CURRENCY: Record<string, string> = {
  NGN: "234",
  GHS: "233",
  KES: "254",
  ZAR: "27",
  GBP: "44",
};

export function callingCodeForCurrency(currency: string): string | undefined {
  return CALLING_CODE_BY_CURRENCY[currency];
}

export function whatsAppNumber(phone: string, defaultCallingCode?: string): string | null {
  const trimmed = phone.trim();
  const digits = trimmed.replace(/\D/g, "");
  let international: string | null = null;

  if (trimmed.startsWith("+")) international = digits;
  else if (digits.startsWith("00")) international = digits.slice(2);
  else if (digits.startsWith("0") && defaultCallingCode) international = defaultCallingCode + digits.slice(1);

  if (!international || international.length < 8 || international.length > 15) return null;
  return international;
}

/** With `text`, WhatsApp opens with the message typed in, ready to send. */
export function whatsAppLink(phone: string, defaultCallingCode?: string, text?: string): string | null {
  const number = whatsAppNumber(phone, defaultCallingCode);
  if (!number) return null;
  return `https://wa.me/${number}${text ? `?text=${encodeURIComponent(text)}` : ""}`;
}

export function telLink(phone: string): string {
  return `tel:${phone.replace(/[^\d+]/g, "")}`;
}

export function mailtoLink(email: string): string {
  return `mailto:${email}`;
}
