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

## Role model (MVP, planned)

| Action | Owner | Admin | Member |
|---|---|---|---|
| Work with contacts, deals, follow-ups, quotations | ✓ | ✓ | ✓ |
| Edit business settings | ✓ | ✓ | ✗ |
| Invite and remove members | ✓ | ✓ (members only) | ✗ |
| Change roles | ✓ | ✗ | ✗ |
| Delete workspace | ✓ | ✗ | ✗ |

Membership changes happen only through database functions. Nobody can raise their own role, and a workspace always keeps at least one owner.

## Required isolation tests (pgTAP, run in CI)

For every application table:

- A member of workspace A can read, create, update and delete A's records.
- A member of A cannot read, update or delete B's records, and cannot insert records into B.
- A signed-in non-member and an anonymous user see nothing.
- A member cannot change their own role, and an admin cannot create an owner.
- The last owner cannot be removed or demoted.

## Known open items

| Item | Status |
|---|---|
| Hosted email templates use token-hash links | **Owner action needed**: see setup.md |
| Custom SMTP for auth emails | Not configured |
| Leaked-password protection | Off (Supabase advisor warning) |
| Server-side minimum password length | To be set in Supabase dashboard |
| CAPTCHA on sign-up | Planned before public launch |
| Security headers / CSP | Planned before launch |
| Rate limiting | Supabase Auth built-in limits only |

## Authentication: how it is implemented

- Sign-up, sign-in, password reset and profile changes run as **Server Actions**. Each validates input with Zod (`lib/validation/auth.ts`) on the server, whatever the browser sent.
- Error messages come from `lib/auth/errors.ts`; raw Supabase errors are never shown.
- Sign-up and forgot-password give the same answer whether or not an email is registered, so they cannot be used to discover accounts.
- Email links go to `/auth/confirm`, which verifies the token hash and only redirects to same-site paths (`lib/auth/redirect.ts`).
- Sign-out is POST-only (`/auth/signout`).
- `proxy.ts` refreshes the session and redirects early. The signed-in layout (`app/(app)/layout.tsx`) and each action verify the user again with `getClaims()`.
- The user's name lives in Supabase user metadata for **display only**. It is never used for permissions.

## Reporting a problem

If you suspect a security issue or data exposure, stop and tell the product owner immediately. Do not test it against production data.
