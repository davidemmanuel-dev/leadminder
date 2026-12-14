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
lib/format/        money, dates, time zones (Intl)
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

Built so far: `profiles`, `workspaces`, `workspace_members`, `workspace_invitations` (Milestone 3) and `contacts` (Milestone 4). The rest is planned. See ADR 0002, ADR 0003 and ADR 0005. Tables: `profiles`, `workspaces`, `workspace_members`, `workspace_invitations`, `contacts`, `deals`, `follow_ups`, `activities`, `quotations` and `quotation_items`.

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

## Future integrations (designed for, not built)

- **Reminders:** a scheduled job finds due follow-ups and writes to an outbox table. Channels (email, push, WhatsApp) read the outbox.
- **Billing:** a `subscriptions` table updated by a payment-provider webhook. Limits are read through a single function.
