# ADR 0004: Money stored as numeric and calculated in the database

- Status: Proposed (2026-12-14)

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
