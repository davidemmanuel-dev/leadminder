# ADR 0003: One contact, many deals; leads are a lifecycle status

- Status: Accepted (2026-12-14), when the owner started Milestone 4. The `contacts` part is built in M4; `deals` and the "won deal makes the contact a customer" rule are built in M5.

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
- Built in M5: winning a deal makes its contact a customer (a database trigger); reopening the deal does not change the contact back. Losing a deal needs a short reason. Deleting a contact also deletes their deals, and the app warns before it does.
