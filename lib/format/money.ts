/**
 * Formats an exact decimal amount (as the database sends it, e.g. "250000.00")
 * in a currency: "₦250,000", or "₦1,500.50" when there are pennies. Display
 * only: money is never calculated in TypeScript (ADR 0004). The string is
 * passed straight to Intl, which formats decimal strings exactly instead of
 * going through a floating-point number.
 */
export function formatMoney(amount: string, currency: string, options: { compact?: boolean } = {}) {
  const format = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    ...(options.compact ? { notation: "compact", maximumFractionDigits: 1, trailingZeroDisplay: "stripIfInteger" } : { minimumFractionDigits: 2, trailingZeroDisplay: "stripIfInteger" }),
  });
  // Intl accepts decimal strings at runtime (ES2023); the TypeScript types lag behind.
  return format.format(amount as unknown as number);
}

/** "₦" for NGN. */
export function currencySymbol(currency: string) {
  const parts = new Intl.NumberFormat("en-NG", { style: "currency", currency, currencyDisplay: "narrowSymbol" }).formatToParts(0);
  return parts.find((part) => part.type === "currency")?.value ?? currency;
}
