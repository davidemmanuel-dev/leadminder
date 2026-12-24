# ADR 0004: Money stored as numeric and calculated in the database

- Status: Accepted (2026-12-14; rounding confirmed 2026-12-24)

## Context
Quotations need exact totals. JavaScript floating-point numbers produce errors such as `0.1 + 0.2 = 0.30000000000000004`.

## Decision
- Store amounts as Postgres `numeric(14,2)`, and quantities as `numeric`.
- Calculate line totals, subtotal, discount, tax and total in a Postgres function or trigger. The stored values are authoritative.
- Each quotation stores its own currency code (ISO 4217), copied from the workspace when it is created.
- TypeScript only formats money for display (`Intl.NumberFormat`) and never does arithmetic on it.
- Rounding rule: round half away from zero to 2 decimal places at the line-total level and again at the final total. This rule must be confirmed when quotations are built.

## Consequences
- Totals are identical everywhere they appear.
- Tests for rounding live in the database test suite.

## First use (Milestone 5: deals)
- `deals.value` is `numeric(14,2)` and each deal stores its currency, copied from the workspace.
- The app reads values as text and validates typed amounts as strings, so they never become JavaScript numbers.
- Column totals and the open-pipeline total are added up in Postgres (`deal_stage_totals`, `deal_open_pipeline_total`). Deals have no rounding step, so the rounding rule above is still to be confirmed with quotations.

## Quotations (Milestone 10): rounding confirmed

- Confirmed by the product owner on 2026-12-24: every amount is rounded to 2 decimal places, half away from zero (Postgres `round()` on `numeric`), at each line total (quantity × unit price), at the discount, and at the tax. The total is subtotal − discount + tax, so it needs no rounding of its own.
- `quotation_items.line_total` and `quotations.subtotal`, `discount_amount`, `tax_amount` and `total` are set only by triggers in `supabase/migrations/20261224120000_quotations.sql`; nobody can write them through the API.
- One discount per quotation, an amount (never more than the subtotal) or a percentage (0–100), and one tax rate (0–100%) on the discounted subtotal.
- Tests: `supabase/tests/09_quotations.test.sql` (3 × ₦33,333.33 = ₦99,999.99; half a kobo rounds up; 10% off ₦100,000 then 7.5% VAT = ₦96,750).
