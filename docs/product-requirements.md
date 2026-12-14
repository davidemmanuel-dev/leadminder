# Product requirements (MVP)

Status: **draft**, pending validation with customer interviews. Labels: *Confirmed* = owner decision; *Proposed* = recommended, not yet approved; *Hypothesis* = needs evidence.

## Positioning

- **Name:** LeadMinder (Confirmed)
- **Promise:** "Never miss a lead." Manage every client, track every opportunity and never miss an important follow-up. (Confirmed)
- **Beachhead segment:** Nigerian web/digital agencies and freelancers, 1–10 people, who sell projects and send quotations. (Proposed)
- **Differentiation** (Hypotheses): a follow-up-first home screen; naira pricing and local payment; quotations at the entry tier; WhatsApp and call quick actions without an API integration; opinionated simplicity.

## Objectives

1. Capture an enquiry in under 30 seconds, including on a phone.
2. Today's and overdue follow-ups are the first thing a user sees.
3. The owner can see every open opportunity and its value at a glance.
4. Quotations can be produced from a deal (Phase 4).
5. Each business's data is isolated, and this is proven by automated tests.

## Users and problems

Owner-operators and team members of small service businesses who currently track enquiries in WhatsApp, spreadsheets, notebooks and memory, so they forget follow-ups, lose context and lose revenue.

## Core workflows

1. **Capture:** add a contact (name plus phone or email), optionally create a deal and schedule the first follow-up.
2. **Daily follow-up:** open Today/Overdue, contact the person, log a note, complete the item, schedule the next one.
3. **Progress a deal:** move it through stages; mark it won (contact becomes a customer) or lost (with a reason).
4. **Quote:** create a quotation from a deal, add items, then print or preview it and track its status.
5. **Team:** the owner invites a member by email; both work in the same workspace.

## Functional requirements

- **Auth:** sign up, email verification, login, logout, forgot and reset password, profile, change password, protected routes, friendly errors.
- **Workspaces:** create (name, currency, time zone); invite by email with a role; manage members; switch between workspaces.
- **Contacts:** create, read, update and delete. Fields: full name (required), email, phone, company name, source, lifecycle (`lead`, `customer`, `inactive`), notes and owner. Search, filters, and WhatsApp/call/email actions. Leads are contacts with lifecycle `lead`; there is no separate table (ADR 0003).
- **Deals:** create, read, update and delete. Fields: title, contact, service, value, expected close date, stage and lost reason. Board view and list view.
  - Fixed stages: New, Contacted, Qualified, Proposal Sent, Negotiation, Won, Lost.
- **Follow-ups:** create, edit and delete. Fields: due date and time, title, notes, contact (required), deal (optional) and assignee. Complete or reopen. Today, Overdue and Upcoming views in the workspace time zone.
- **Activity history:** written automatically by the database and shown on the contact profile.
- **Dashboard:** real figures only, with empty states when there is no data.
- **Settings:** business name, contact details, address, logo, currency and time zone.
- **Quotations:** line items, discount and tax; totals calculated in the database; statuses Draft, Sent, Accepted, Rejected and Expired; print-ready preview.
- **Data rights:** CSV export, account deletion, workspace deletion by the owner.

## Non-functional requirements

- Main lists respond in under 1 second for up to 10,000 contacts.
- Usable from 360 px wide screens upward.
- Accessibility target is WCAG 2.1 AA, and the pipeline board works without drag-and-drop.
- Production data is kept on a plan with daily backups, and all schema changes are versioned migrations.
- Currency and time zone come from workspace settings; the interface is English only for the MVP.
- Collect only the fields listed here.

## Acceptance criteria (examples)

- An unverified user cannot reach the signed-in area. After verifying, they land on workspace onboarding.
- A user in workspace A can never read, change or delete workspace B's rows, and pgTAP tests prove this for every table and operation.
- A follow-up due at 09:00 in `Africa/Lagos` shows under Today that day and under Overdue from 09:01.
- A quotation with 3 × ₦33,333.33 shows a subtotal of exactly ₦99,999.99.
- Empty lists and the dashboard show a helpful next action, never fabricated numbers.

## Out of scope for the MVP

AI features, WhatsApp/Instagram/email integrations, email marketing, accounting, payment processing, inventory, native apps, automation builders, advanced reporting, enterprise permissions, integration marketplace.

## Open business questions

- Free-plan limits. The current hypothesis of 20 active leads may be too restrictive compared with Bigin Free and HubSpot Free.
- Pricing per workspace or per seat (per workspace with seat caps is proposed).
- Final prices and payment provider. No billing work until decided.
