# Security

LeadMinder stores businesses' customer data. A leak between workspaces would be the most damaging failure the product can have, so these rules are not optional.

## Rules

1. **The database is the security boundary.** The publishable key is public, so anyone can call the Supabase API directly. Every table with application data has Row Level Security enabled, with separate SELECT, INSERT, UPDATE and DELETE policies.
2. **Authorisation comes from `workspace_members` only.** Never from `user_metadata` (users can edit it), and never from a workspace ID trusted because the browser sent it.
3. **Verify identity on the server** with `supabase.auth.getClaims()` (or `getUser()`). Never authorise using `getSession()` alone.
4. **Checks in `proxy.ts` are not enough on their own.** The signed-in layout, every Server Action and RLS each enforce access.
5. **No service-role or secret key in this app.** Privileged operations are narrowly scoped `SECURITY DEFINER` Postgres functions with `search_path = ''`, which check membership themselves.
6. **Validate all input on the server** with Zod. Database constraints are the last line of defence.
7. **Never show raw errors to users.** Log a short code, not personal data.
8. **Never commit secrets.** `.env*` is git-ignored except `.env.example`, which holds placeholders only.

## Role model (built in Milestone 3)

| Action | Owner | Admin | Member |
|---|---|---|---|
| Work with contacts, deals, follow-ups, quotations | ✓ | ✓ | ✓ |
| Edit business settings | ✓ | ✓ | ✗ |
| Invite and remove members | ✓ | ✓ (members only) | ✗ |
| Change roles | ✓ | ✗ | ✗ |
| Delete workspace | ✓ (arrives in M11) | ✗ | ✗ |
| Leave a workspace | ✓ (if another owner remains) | ✓ | ✓ |

Membership changes happen only through database functions. Nobody can raise their own role, and a workspace always keeps at least one owner.

## Required isolation tests (pgTAP, run in CI)

For every application table:

- A member of workspace A can read, create, update and delete A's records.
- A member of A cannot read, update or delete B's records, and cannot insert records into B.
- A signed-in non-member and an anonymous user see nothing.
- A member cannot change their own role, and an admin cannot create an owner.
- The last owner cannot be removed or demoted.

## Workspaces: how they are implemented

- Migration `supabase/migrations/20261214180657_workspaces.sql`. Undo script (development only, deletes data): `supabase/rollbacks/20261214180657_workspaces_down.sql`.
- RLS is on for every table. Signed-in users can only **read** their own workspaces, their teammates' memberships and profiles, and (owners and admins) open invitations. Owners and admins can **update** only the workspace's name, currency and time zone.
- No one can insert, delete or edit membership or invitation rows directly. Those changes go through `SECURITY DEFINER` functions with `search_path = ''`, which check the caller's role first. Anonymous visitors cannot call them.
- Permission helpers (`private.is_member`, `private.has_role`, `private.shares_workspace`) live in the `private` schema, which the API does not expose.
- **Invitations** are private links. The token is random (244 bits) and only its SHA-256 hash is stored; the hash column cannot be read through the API. A link works once, expires after 7 days, and can only be accepted by a signed-in user whose **confirmed** email matches the invited address. LeadMinder does not send invitation emails yet: the inviter copies the link.
- The active workspace cookie (`lm_workspace`) is a preference only, checked against real memberships on every request. The pending-invite cookie (`lm_invite`) only lets onboarding offer the invitation again; it grants nothing.
- Profiles (names) are copied from the account's name by a database trigger. Names are for display only and are never used for permissions.

## Contacts: how they are implemented (Milestone 4)

- Migration `supabase/migrations/20261214185106_contacts.sql`. Undo script (development only, deletes every contact): `supabase/rollbacks/20261214185106_contacts_down.sql`.
- RLS is on. Any member of a workspace can read, add, edit and delete that workspace's contacts (all four policies call `private.is_member`). Non-members and anonymous visitors see nothing.
- Column grants stop a few things even for members: a contact can never be **moved** to another workspace (`workspace_id` is not updatable), its `id` and `created_by` are set by the database and cannot be chosen or forged, and timestamps are set by the database.
- The owner of a contact must be a member of the same workspace (a composite foreign key to `workspace_members`). When someone leaves, their contacts stay and simply have no owner.
- The app takes the workspace from `requireWorkspace()` and always adds `workspace_id` to its queries, but the database rules above are what protect the data.
- Search text is cleaned before it reaches the database filter (`sanitizeSearch`) so it cannot change the query.
- Tests: `supabase/tests/03_contacts.test.sql` (31 checks), including a person who belongs to two workspaces trying to move a contact between them.

## Deals: how they are implemented (Milestone 5)

- Migration `supabase/migrations/20261223091242_deals.sql`. Undo script (development only, deletes every deal): `supabase/rollbacks/20261223091242_deals_down.sql`.
- RLS is on, with the same four member-only policies as contacts. Non-members and anonymous visitors see nothing.
- Composite foreign keys mean a deal can only point at a contact **and** an owner in its own workspace. A deal can never be moved to another workspace (`workspace_id` is not updatable).
- The database sets `id`, `created_by`, `currency` (copied from the workspace), `stage_changed_at`, `closed_at` and the timestamps; users cannot choose or forge them.
- The pipeline-total functions run as the caller (`SECURITY INVOKER`), so RLS decides which deals count; anonymous visitors cannot call them. No new `SECURITY DEFINER` functions were added.
- The "won deal makes the contact a customer" trigger also runs as the caller, so it can only change contacts the user could change anyway.
- Tests: `supabase/tests/04_deals.test.sql` (49 checks), including linking a deal to another workspace's contact, forging the currency, and a person in two workspaces trying to move a deal between them.

## Follow-ups: how they are implemented (Milestone 6)

- Migration `supabase/migrations/20261223101424_follow_ups.sql`. Undo script (development only, deletes every follow-up): `supabase/rollbacks/20261223101424_follow_ups_down.sql`.
- RLS is on, with the same four member-only policies as contacts and deals. Composite foreign keys keep the contact, deal and assignee in the same workspace.
- Who finished a follow-up and when are set by the database and cannot be forged. The contact, deal and workspace are fixed once it exists.
- `complete_follow_up` and `undo_complete_follow_up` run as the caller (`SECURITY INVOKER`), so RLS applies; anonymous visitors cannot call them.
- Tests: `supabase/tests/05_follow_ups.test.sql` (39 checks). One of them fails if **any** table in the `public` schema has RLS off.

## Messages, history and the morning summary: how they are implemented (Step 3)

- `message_templates`: members read, add, edit and delete their workspace's messages. Only the name and text can be changed.
- `activities`: members read and add. Nobody can edit or delete a line, or write one in someone else's name. Only the name of a ready-made message is kept, never the text that was sent.
- `morning_summaries`: people see and change only their own row, and only whether it is on and at what time. Owners can't see a teammate's.
- `claim_due_summaries`, `release_summary` and `claim_summary_test` can read other people's follow-ups and email addresses, so only `service_role` may run them. Only the Edge Function `morning-summary` has that role; the web app never does.
- The Edge Function checks its caller itself: the timer's secret, or a signed-in user's token. A test email only goes to that user's own address, at most once a minute.
- Import: the spreadsheet is read in the browser and never uploaded. Only the matched columns are sent, and the server checks every row again.
- Tests: `supabase/tests/06_messages.test.sql` and `07_morning_summaries.test.sql`.

## Business settings and logos: how they are implemented (M9)

- Migration `supabase/migrations/20261224100000_business_settings.sql` adds phone, email, address and logo to `workspaces`. Owners and admins can update them (the existing update policy); members only read them. Undo script (deletes these details): `supabase/rollbacks/20261224100000_business_settings_down.sql`.
- Logos are in the **private** `logos` storage bucket (PNG, JPG or WebP, 1 MB at most), in a folder named after the workspace id. Members can see their own business's logo; only owners and admins can add, replace or remove it. Nobody can store a file outside their business's folder, and the saved logo path must point into the business's own folder.
- The app shows logos only through short-lived signed links, never a public address. Server Actions take the business from `requireWorkspace()` and check the role before saving.
- Tests: `supabase/tests/08_business_settings.test.sql` (24 checks).

## Quotations: how they are implemented (M10)

- Migration `supabase/migrations/20261224120000_quotations.sql`; undo script (deletes all quotations): `supabase/rollbacks/20261224120000_quotations_down.sql`.
- `quotations` and `quotation_items`: RLS on, members of the business read, add, change and delete. Composite keys stop a quotation pointing at another business's client or deal, and an item at another business's quotation.
- Numbers (Q-0001…), the currency and every total are set by the database. People can't write those columns, and the per-business counter lives in the `private` schema, which the API does not expose.
- Accepted and rejected quotations are final: the database refuses changes to their items (`quotation_locked`).
- Tests: `supabase/tests/09_quotations.test.sql` (31 checks).

## Client history: how it is written (M7)

- Migration `supabase/migrations/20261224140000_client_history.sql`; undo script (deletes the lines the database wrote): `supabase/rollbacks/20261224140000_client_history_down.sql`.
- The database writes a line in `activities` itself when a client is added or changes label, when a deal is added, moves stage, or is won or lost, and when a quotation is made or changes status. These lines come only from triggers, in the business of the row that changed and in the name of the person who changed it.
- People can still add only WhatsApp lines, and nobody can edit or delete a line. A line's link to a deal or quotation stays inside the same business and is cleared (the line stays) when that deal or quotation is deleted.
- Tests: `supabase/tests/10_client_history.test.sql` (15 checks).

## Data rights: downloads and deleting (M11)

- **Downloads** (`app/(app)/more/data/[list]/route.ts`): CSV files of clients, deals, quotations (one line per item) and follow-ups. They are for owners and admins only, read through RLS, and always for the business the server resolved. Cells that start with `=`, `+`, `-` or `@` get a leading apostrophe so spreadsheets can't run them as formulas, and responses are `Cache-Control: private, no-store`. The PDF versions (`?format=pdf`) go through exactly the same checks and reads; the logo is downloaded through the user's own storage access, and PDFs carry text only (no scripts or links).
- **Deleting a business:** `public.delete_workspace(id, confirm_name)` (SECURITY DEFINER, empty search_path). Only an owner can run it, and only with the exact business name. Every business table cascades from `workspaces`; the app removes the logo through the Storage API first.
- **Deleting an account:** `public.delete_my_account(confirm_email)` takes the caller's own email (any capitals). It is refused (`sole_owner`) while the caller is the only owner of a business that has other people (`public.account_blockers()` lists them). It deletes the businesses where the caller is the only person, then the login; in shared businesses their clients, deals and follow-ups stay, unassigned.
- Migration `supabase/migrations/20261224160000_data_rights.sql`; tests `supabase/tests/11_data_rights.test.sql` (18 checks).

## Known open items

| Item | Status |
|---|---|
| Hosted email templates | Supabase defaults until custom SMTP is set up; see setup.md |
| Custom SMTP for auth emails | Not configured |
| Leaked-password protection | Off (Supabase advisor warning) |
| Server-side minimum password length | To be set in Supabase dashboard |
| CAPTCHA on sign-up | Planned before public launch |
| Security headers / CSP | Planned before launch |
| CSP and the theme script | The small inline script in `app/layout.tsx` (light or dark before first paint) needs a hash or nonce when the CSP is added |
| Rate limiting | Supabase Auth built-in limits only. Workspaces: at most 10 owned per user and 50 open invitations per workspace |
| Supabase advisor: "signed-in users can execute SECURITY DEFINER function" (8 warnings) | **Intended.** These are the membership functions; each checks the caller's role itself, and anonymous visitors cannot call them (ADR 0002). Covered by `supabase/tests/02_membership_functions.test.sql` |
| Supabase advisor: unindexed foreign keys (`invited_by`, `accepted_by`, `created_by`) | Low priority. Add indexes in a later migration (`deals.created_by` is indexed) |
| Deleting an account that is a workspace's only owner | To handle in M11 (account deletion): today the workspace would be left without an owner |

## Authentication: how it is implemented

- Sign-up, sign-in, password reset and profile changes run as **Server Actions**. Each validates input with Zod (`lib/validation/auth.ts`) on the server, whatever the browser sent.
- Error messages come from `lib/auth/errors.ts`; raw Supabase errors are never shown.
- Sign-up and forgot-password give the same answer whether or not an email is registered, so they cannot be used to discover accounts.
- Changing a password while signed in needs the current password. Resetting a forgotten one relies on the emailed link instead.
- Email links go to `/auth/confirm`, which exchanges Supabase's one-time code (or verifies a token hash) and only redirects to same-site paths (`lib/auth/redirect.ts`).
- Sign-out is POST-only (`/auth/signout`).
- `proxy.ts` refreshes the session and redirects early. The signed-in layout (`app/(app)/layout.tsx`) and each action verify the user again with `getClaims()`.
- The user's name lives in Supabase user metadata for **display only**. It is never used for permissions.

## Reporting a problem

If you suspect a security issue or data exposure, stop and tell the product owner immediately. Do not test it against production data.

## Supabase advisor warnings (reviewed 2026-12-23, development project)

| Warning | Verdict |
|---|---|
| 8 membership functions run with raised rights and can be called by signed-in users | Intended. Each one checks who is calling, `anon` can't run them, `search_path` is empty, and `supabase/tests/` covers them. Moving the checks out would weaken them. |
| Leaked-password protection is off | Matters before real customers. Needs Supabase's Pro plan. |
| 3 foreign keys without an index (who created a workspace, who sent or accepted an invitation) | Only slows down deleting a user when there are many rows. Needs a migration, so the owner decides. |
| 14 unused indexes | Expected: the project is almost empty. Keep them, and look again once there is real use. |

## Browser protections and attack test (2026-12-24)

- Every response carries a Content-Security-Policy (`security-headers.ts`, wired in `next.config.ts`): only LeadMinder itself and the Supabase project may be loaded or contacted, nobody may frame the app (`frame-ancestors 'none'` and `X-Frame-Options: DENY`), plus HSTS, `nosniff`, a strict referrer policy and a permissions policy. Scripts still allow `'unsafe-inline'` because Next.js writes inline scripts and the pages are prerendered; a nonce-based policy would need every page to be dynamic. `tests/e2e/security.spec.ts` checks the headers.
- Links in emails (`lib/site-origin.ts`) come from `SITE_URL`, else Vercel's own deployment address, never from the request's Host header. The live domain is `leadminder.com.ng` (`www` forwards to it); Vercel passes it as the production address. Set `SITE_URL` only to override it.
- Sign-out rejects POSTs from other sites (Origin check). Logos must start with real PNG, JPEG or WebP bytes, whatever type the browser reports.
- Attack test against the local stack, with two accounts: a stranger could not read, change, delete or plant rows in another business through the database, could not link his rows to another business's client, could not call any membership or totals function on another business, and could not list, read or upload logos there. A member could not make himself owner, remove the owner, rename or delete the business, read invitation tokens, invite an owner, read others' morning email settings or delete the logo. `npm audit` found nothing.
- Still to decide on the hosted Supabase project: leaked-password protection, the redirect URL allow-list for the final domain, and auth rate limits (defaults: 30 sign-ins or sign-ups per 5 minutes per IP).

## Legal pages, consent and permissions (2026-12-24)

- Privacy Policy (`/privacy`), Terms of Service (`/terms`) and Cookies (`/cookies`) are written for the Nigeria Data Protection Act 2023 (and the UK/EU GDPR). They are a draft for a Nigerian lawyer to review before launch. Facts they share are in `lib/legal/info.ts`; raise `TERMS_VERSION` when either changes in a way people must agree to again.
- Sign-up needs a ticked box ("18 or older, agree to the Terms and Privacy Policy"). The version and time are saved on the account (`accepted_terms_version`, `accepted_terms_at` in user metadata) as the record of consent. Anyone whose saved version is older, or missing (accounts made before, or with Google), sees a notice in the app until they tap Agree.
- Only essential cookies are used, so the cookie notice informs rather than asks. Adding analytics, ads or any tracking needs a real opt-in first, and an update to `/cookies`.
- Before the phone's contact picker opens, LeadMinder explains what will be shared and lets people say no; the phone then asks its own permission. Camera, microphone and location are never used and are blocked by the Permissions-Policy header.
- Google sign-in is built but off until `NEXT_PUBLIC_GOOGLE_SIGN_IN=on` (setup in `docs/google-sign-in.md`); it returns through `/auth/confirm` like email links.
