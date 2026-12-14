/**
 * Formats an exact decimal amount (as the database sends it, e.g. "250000.00")
 * in a currency, e.g. "₦250,000.00". Display only: money is never calculated in
 * TypeScript (ADR 0004). The string is passed straight to Intl, which formats
 * decimal strings exactly instead of going through a floating-point number.
 */
export function formatMoney(amount: string, currency: string, options: { compact?: boolean } = {}) {
  const format = new Intl.NumberFormat("en-NG", {
    style: "currency",
    currency,
    currencyDisplay: "narrowSymbol",
    ...(options.compact ? { notation: "compact", maximumFractionDigits: 1 } : { minimumFractionDigits: 2 }),
  });
  // Intl accepts decimal strings at runtime (ES2023); the TypeScript types lag behind.
  return format.format(amount as unknown as number);
}
