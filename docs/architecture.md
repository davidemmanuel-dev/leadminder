# Architecture

Last reviewed: 2026-12-14. Update this file when an architectural decision changes, and record the reason in `docs/adr/`.

## Overview

LeadMinder is a **modular monolith**: one Next.js application (App Router) deployed on Vercel, using Supabase for Postgres and authentication. There is no separate API server.

```
Browser ──> Next.js on Vercel (Server Components, Server Actions, Route Handlers)
               │   uses the signed-in user's session
               ▼
            Supabase (Auth + Postgres with Row Level Security)
```

The browser may also talk to Supabase directly with the public publishable key. Security therefore lives in the database (RLS), not only in the app. See [security.md](security.md).

## Current state

| Area | Status |
|---|---|
| Supabase clients (`lib/supabase/client.ts`, `lib/supabase/server.ts`) | Done; follow the official `@supabase/ssr` pattern |
| Session refresh (`proxy.ts`) | Done; uses `getClaims()`, redirects signed-out visitors from protected pages |
| Authentication | Done (Milestone 2): register, confirm email, login, logout, forgot/reset password, profile (name, password), protected `(app)` area |
| Workspaces (Milestone 3) | `profiles`, `workspaces`, `workspace_members`, `workspace_invitations` with RLS and membership functions (`supabase/migrations/20261214180657_workspaces.sql`); onboarding, team page, invitation links, workspace switcher |
| Contacts (Milestone 4) | `contacts` table with RLS (`supabase/migrations/20261214185106_contacts.sql`); list with search, status filter and pages, add, edit, delete, one-tap call/WhatsApp/email links (`app/(app)/contacts/`, `lib/contacts/`) |
| Deals (Milestone 5) | `deals` table with RLS and pipeline-total functions (`supabase/migrations/20261214204000_deals.sql`); board and list views, add, edit, move between stages, win/lose, delete, deals on the contact page (`app/(app)/deals/`, `lib/deals/`) |
| Tests and CI | Vitest unit tests, Playwright browser tests and GitHub Actions CI (with a local Supabase stack); pgTAP database security tests (`supabase/tests/`) |

## Target folder structure

No `src/` directory. The `@/` import alias maps to the repository root.

```
app/
  (auth)/          login, register, forgot-password, reset-password
  auth/confirm/    email verification and recovery callback (route handler)
  auth/signout/    POST-only sign-out
  (app)/           signed-in area; its layout verifies the user
  onboarding/      create a workspace (outside (app): needs no workspace)
  invite/[token]/  view and accept an invitation link
components/ui/     shared UI components (Tailwind, no UI library yet)
components/<feature>/
lib/supabase/      Supabase clients
lib/auth/          verified-user helpers
lib/workspace/     active workspace and role helpers
lib/validation/    Zod schemas shared by forms and Server Actions
lib/<feature>/     actions.ts (mutations) and queries.ts (reads)
lib/format/        money and dates (Intl), display only
types/database.ts  generated from the development project's schema; regenerate after each migration
supabase/migrations/  versioned SQL
supabase/tests/       pgTAP database tests
supabase/rollbacks/   manual undo scripts (never run automatically)
tests/             Vitest unit tests and Playwright end-to-end tests
docs/
proxy.ts
```

## Key conventions

- **Server Components by default.** Client Components only where interactivity needs them.
- **Next.js 16.5 specifics.** `proxy.ts` replaces `middleware.ts`. `cacheComponents` is on, so code that reads cookies must sit inside `<Suspense>`. Read `node_modules/next/dist/docs/` before writing Next.js code.
- **Mutations go through Server Actions.** Each action validates its input with Zod, calls Supabase as the signed-in user, and returns friendly errors. Raw database errors are never shown to users.
- **Multi-step changes** (for example, create a workspace and its owner membership) run as single Postgres functions so they are atomic.
- **Money** is stored as Postgres `numeric` and calculated in the database. It is only formatted in TypeScript. See ADR 0004.
- **Dates:** timestamps are stored as `timestamptz` and displayed in the workspace's IANA time zone.

## Data model

Built so far: `profiles`, `workspaces`, `workspace_members`, `workspace_invitations` (Milestone 3), `contacts` (Milestone 4) and `deals` (Milestone 5). The rest is planned. See ADR 0002, ADR 0003 and ADR 0005. Tables: `profiles`, `workspaces`, `workspace_members`, `workspace_invitations`, `contacts`, `deals`, `follow_ups`, `activities`, `quotations` and `quotation_items`.

```
auth.users 1─1 profiles
workspaces 1─* workspace_members *─1 auth.users
workspaces 1─* workspace_invitations
workspaces 1─* contacts 1─* deals
contacts   1─* follow_ups *─0..1 deals
contacts   1─* quotations *─0..1 deals ; quotations 1─* quotation_items
workspaces 1─* activities
```

Every business table has a `workspace_id`. Child tables reference parents with composite foreign keys `(workspace_id, parent_id)`, so a record can never be linked across workspaces.

## Workspaces: how the app uses them

- `lib/workspace/current.ts` → `requireWorkspace()` returns the verified user, their memberships (read through RLS) and the **active workspace**. The `(app)` layout calls it, so pages inside `(app)` always have a workspace; users without one go to `/onboarding`.
- The active workspace is remembered in the `lm_workspace` cookie, but only as a preference: it is used only if it names one of the user's real memberships (`pickActiveMembership`).
- Server Actions use the workspace returned by `requireWorkspace()`, never a workspace id from the form. The database functions check the role again.
- Membership changes call the Postgres functions (`create_workspace`, `create_invitation`, `accept_invitation`, `revoke_invitation`, `change_member_role`, `remove_member`) through `supabase.rpc`. Their error codes are mapped to messages in `lib/workspace/errors.ts`.

## Contacts: how the app uses them

- "Leads" are contacts whose status (`lifecycle`) is `lead` (ADR 0003). There is no separate leads table.
- Reading: `lib/contacts/queries.ts` (server-only). Writing: Server Actions in `lib/contacts/actions.ts`, which take the workspace from `requireWorkspace()` and validate with `lib/validation/contact.ts`.
- Search, status and page live in the URL (`/contacts?q=…&status=lead&page=2`), so a filtered list can be bookmarked or shared with a teammate.
- WhatsApp links need an international number. A local number such as `0803…` gets the country code that matches the workspace currency (NGN → +234, GHS → +233, KES → +254, ZAR → +27, GBP → +44); see `lib/contacts/links.ts`.

## Deals: how the app uses them

- A deal is always with one contact; a contact can have many deals (ADR 0003). The stages are fixed: New, Contacted, Qualified, Proposal sent, Negotiation, Won, Lost.
- `/deals` shows a **board** (one column per stage) or a **list** (`/deals?view=list&stage=won&page=2`). Stages change with a drop-down and a Move button on each card and on the deal page, so the board works by keyboard and on phones without drag-and-drop. On a phone the columns stack; on a wide screen the board scrolls sideways.
- Losing a deal needs a short reason. Winning one makes its contact a customer; the database does this (a trigger), so it happens however the deal is won.
- Money: the value is `numeric(14,2)`. The app reads it as text (`value::text`), validates typed amounts as strings (`normalizeAmount`) and never turns them into JavaScript numbers. Column and pipeline totals are added up by the database (`deal_stage_totals`, `deal_open_pipeline_total`). Each deal stores the currency it was created in, copied from the workspace.
- Deleting a contact deletes their deals; the contact page warns about this.
- Reading: `lib/deals/queries.ts`. Writing: `lib/deals/actions.ts`, which take the workspace from `requireWorkspace()` and validate with `lib/validation/deal.ts`.
- Adding a deal lists the workspace's first 1,000 contacts by name. For larger workspaces, use "Add deal" on the contact's page; a searchable picker can come later.

## Design system

- **Two themes.** Light: light pages, black sidebar, black buttons and main figure. Dark: dark pages, black sidebar, white buttons and main figure. The app follows the device's setting; the switch in the sidebar (System, Light, Dark) overrides it and is remembered in the browser (`lm-theme`). A tiny script in `app/layout.tsx` applies it before the page paints, so there is no flash.
- **Named colours, not raw greys.** `app/globals.css` defines tokens such as `page`, `surface`, `sunken`, `ink`, `muted`, `line`, `primary`, `hero`, `accent`, `danger`, `success`, `warn`, each with a light and a dark value. Use them as Tailwind classes (`bg-surface`, `text-muted`…). The `dark:` variant follows the `dark` class on `<html>`.
- **Shared components.** `components/ui/`: `ButtonLink`/`buttonClasses` (primary, secondary, ghost, danger), round `IconLink` buttons with a tooltip, `Badge` pills with a dot, `StatCard`, `Segmented` filters, `PageHeader`, `Initials`. `components/layout/`: sidebar menu, theme switch, quick-add button.
- **Animations** (`app/motion.css`, `components/motion/`). The owner chose all 20 from a reference list: 3D tilt and edge glow on the main figure card, digits popping in on figures, label swaps and shimmering "Saving…" on buttons, confetti when a deal is won, a gooey quick-add button, an icon swap on the theme switch, a drawing tick on success toasts and the getting-started checklist, lifting avatar groups, a fanning card stack, a shake on fields with errors, search text dissolving when cleared, blurred cross-fade when a page loads, line-by-line title reveal, dropdown that grows from its button, toasts that leave faster than they arrive, particles when an invite link is copied, and arrows that grow on hover. Every animation is short, never blocks a click, and is switched off when the device asks for reduced motion.

## Future integrations (designed for, not built)

- **Reminders:** a scheduled job finds due follow-ups and writes to an outbox table. Channels (email, push, WhatsApp) read the outbox.
- **Billing:** a `subscriptions` table updated by a payment-provider webhook. Limits are read through a single function.
