// Tidies numbers while they are typed, so a long one is easy to check. Only
// adds or moves spaces and commas: the digits stay exactly as typed.

/** "08031234567" as "080 3123 4567", and "+2348031234567" as "+234 803 123 4567". Anything unusual is left alone. */
export function groupPhone(typed: string) {
  if (!/^\+?[\d ]*$/.test(typed)) return typed;
  const digits = typed.replace(/\D/g, "");
  const cut = (...sizes: number[]) => {
    let from = 0;
    return [...sizes.map((size) => digits.slice(from, (from += size))), digits.slice(from)].filter(Boolean).join(" ");
  };
  if (typed.startsWith("+")) return `+${cut(3, 3, 3)}`;
  return digits.startsWith("0") && digits.length <= 11 ? cut(3, 4) : typed;
}

/** "45000000" as "45,000,000". Works on the text only, so nothing is ever rounded. Anything that isn't an amount is left alone. */
export function groupAmount(typed: string) {
  const match = /^([\d,]+)(\.\d*)?$/.exec(typed.trim());
  if (!match) return typed;
  return match[1].replaceAll(",", "").replace(/\B(?=(\d{3})+$)/g, ",") + (match[2] ?? "");
}
