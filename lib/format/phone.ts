/** Accepts a number typed any way ("0803-123 4567") and keeps only what matters: digits, and a + in front. */
export function cleanPhone(phone: string): string {
  const digits = phone.replace(/\D/g, "");
  return phone.trim().startsWith("+") ? `+${digits}` : digits;
}

/** In short groups that are easy to read out: "080 3123 4567", "+234 803 123 4567". */
export function formatPhone(phone: string): string {
  const clean = cleanPhone(phone);
  if (/^0\d{10}$/.test(clean)) return clean.replace(/^(\d{3})(\d{4})(\d{4})$/, "$1 $2 $3");
  const digits = clean.replace("+", "");
  if (digits.length < 8) return clean;
  // From the end: four, then threes, and whatever is left in front.
  const groups = [digits.slice(-4)];
  for (let rest = digits.slice(0, -4); rest; rest = rest.slice(0, -3)) groups.unshift(rest.slice(-3));
  return (clean.startsWith("+") ? "+" : "") + groups.join(" ");
}

/**
 * For searching: finds a number however it was typed or saved, with or without
 * spaces, starting 0 or +234. Null when the text isn't a phone number.
 */
export function phoneSearchPattern(text: string): string | null {
  if (!/^\+?[0-9 ()./-]+$/.test(text.trim())) return null;
  const digits = text.replace(/\D/g, "").replace(/^(00)?234(?=\d{3})/, "").replace(/^0(?=\d{3})/, "");
  return digits.length >= 3 ? `%${digits.split("").join("%")}%` : null;
}
