# Testing

No process can promise zero bugs. These layers catch different kinds of mistakes early, and each runs automatically in CI.

| Layer | Tool | Catches | Where | Status |
|---|---|---|---|---|
| Lint | ESLint | Risky patterns and React/Next.js mistakes | `npm run lint` | Active |
| Types | TypeScript (`next typegen && tsc`) | Wrong data shapes, typos, missing fields | `npm run typecheck` | Active |
| Unit | Vitest | Logic errors in plain TypeScript (validation, formatting, dates) | `tests/unit/`, `npm test` | Active |
| Database security | pgTAP via `supabase test db` | Row Level Security holes; one workspace seeing another's data | `supabase/tests/` | Active |
| End-to-end | Playwright | Broken user journeys in a real browser (sign up, add contact, …) | `tests/e2e/`, `npm run test:e2e` | Active |
| Build | `next build` | Anything that would fail to deploy | `npm run build` | Active |

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`. A pull request should not be merged while CI is red. It has two jobs:

1. **checks**: lint, typecheck, unit tests and build. It uses placeholder Supabase values and never connects to Supabase.
2. **e2e**: starts a temporary local Supabase (database, auth and the Mailpit test inbox) in Docker, applies the migrations, runs the pgTAP database security tests (`supabase test db`), then builds the app against it and runs the Playwright tests. That includes the full journey: register, confirm by email, sign in, edit profile, sign out, reset password. Nothing touches the hosted Supabase project, and no real emails are sent.

Real keys must never be committed.

## Browser tests (Playwright)

- `tests/e2e/guards.spec.ts` covers redirects, server-side validation and safe redirects. It needs no database, so it runs anywhere and checks a mobile viewport too.
- `tests/e2e/auth-flow.spec.ts` is the full sign-up and password-reset journey. It needs the local Supabase stack and its inbox (`MAILPIT_URL`), so it is skipped elsewhere and **required** in CI.
- `tests/e2e/workspace-flow.spec.ts` is the team journey: create a workspace, invite a teammate by link, the teammate registers and joins, roles change, the last owner cannot leave. Same requirements as the auth flow.
- `tests/e2e/contacts-flow.spec.ts` is the contacts journey: add contacts, check the WhatsApp and email links, search, filter by status, edit, delete, and confirm that another business cannot open the contact's page. Same requirements as the auth flow.
- `tests/e2e/deals-flow.spec.ts` is the deals journey: add a contact and a deal from their page, server-side checks on the title and value, move a deal, see exact pipeline totals on the board, lose a deal with a reason and win one from the board (the contact becomes a customer), the list view, editing, another business cannot open the deal, and deleting. Same requirements as the auth flow.

If port 3000 is busy, use another one for both the app and the links in emails: set `E2E_PORT=3100` for the tests and `SUPABASE_AUTH_SITE_URL=http://localhost:3100` before `npx supabase start`.

Run them locally after a build:

```bash
npm run build
npm run test:e2e
```

## Database security tests (pgTAP)

`supabase/tests/*.test.sql` sign in as different test users inside a transaction and check what each one can see and change. Everything is rolled back afterwards.

- `01_workspace_isolation.test.sql`: one workspace cannot read or change another's data; anonymous visitors and non-members see nothing; nobody can write membership rows directly.
- `02_membership_functions.test.sql`: creating workspaces, invitations (who can invite whom, email must match, expiry, single use), role changes and removals, and that a workspace always keeps an owner.
- `03_contacts.test.sql`: members can add, edit and delete their own workspace's contacts; other workspaces, non-members and anonymous visitors cannot; a contact cannot be moved between workspaces; its owner must be a teammate; when someone leaves the team their contacts stay.
- `04_deals.test.sql`: the same isolation checks for deals, plus: a deal can only be linked to its own workspace's contacts and teammates; the currency, creator and closing date cannot be forged; a lost reason only stays on lost deals; winning a deal makes the contact a customer; pipeline totals are exact and only count visible deals; deleting a contact deletes their deals.

They run in CI. To run them on your own computer you need Docker:

```bash
npx supabase start
npx supabase test db
```

## Writing tests

For every feature, cover:

1. Normal success.
2. Invalid input.
3. Missing data.
4. Unauthorised access.
5. Unexpected errors.
6. Boundaries (limits, time zones, rounding).
7. Data integrity.
8. Mobile layout, where relevant.

- Unit test files are named `*.test.ts` and live in `tests/unit/`. Import app code with the `@/` alias.
- Every new database table gets pgTAP isolation tests before it ships. See [security.md](security.md).
- Never skip or disable a failing test to get CI green. Fix the cause, or explain why the test is wrong.
