# ADR 0003: One contact, many deals; leads are a lifecycle status

- Status: Proposed (2026-12-14). Awaiting owner approval before the CRM schema is built.

## Context
The brief lists both "leads" and "contacts". A separate `leads` table duplicates fields and needs a lossy "convert lead" step, which confuses freelancers.

## Decision
- `contacts` holds people, with a plain `company_name` text field for the MVP and no companies table.
- `contacts.lifecycle` is `lead`, `customer` or `inactive`. It becomes `customer` when any of the contact's deals is won.
- `deals` holds opportunities. A contact can have many deals, so a repeat customer gets a new deal, not a new contact.
- Pipeline stages are a fixed set enforced by a check constraint.

## Alternatives considered
- Separate `leads` and `contacts` tables (Salesforce style): rejected because of duplication and the conversion step.
- A `companies` table now: deferred, since there is little value for 1–10 person agencies. It can be added by migration.
- Per-workspace custom stages now: deferred as a contained migration for later.

## Consequences
- "Leads" in the interface is a filtered view of contacts.
- History for a person stays in one place across multiple deals.
