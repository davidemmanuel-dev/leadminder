# Testing

No process can promise zero bugs. These layers catch different kinds of mistakes early, and each runs automatically in CI.

| Layer | Tool | Catches | Where | Status |
|---|---|---|---|---|
| Lint | ESLint | Risky patterns and React/Next.js mistakes | `npm run lint` | Active |
| Types | TypeScript (`next typegen && tsc`) | Wrong data shapes, typos, missing fields | `npm run typecheck` | Active |
| Unit | Vitest | Logic errors in plain TypeScript (validation, formatting, dates) | `tests/unit/`, `npm test` | Active |
| Database security | pgTAP via `supabase test db` | Row Level Security holes; one workspace seeing another's data | `supabase/tests/` | From Milestone 3 |
| End-to-end | Playwright | Broken user journeys in a real browser (sign up, add contact, …) | `tests/e2e/`, `npm run test:e2e` | Active |
| Build | `next build` | Anything that would fail to deploy | `npm run build` | Active |

## Continuous integration

`.github/workflows/ci.yml` runs on every pull request and on every push to `main`. A pull request should not be merged while CI is red. It has two jobs:

1. **checks**: lint, typecheck, unit tests and build. It uses placeholder Supabase values and never connects to Supabase.
2. **e2e**: starts a temporary local Supabase (database, auth and the Mailpit test inbox) in Docker, builds the app against it and runs the Playwright tests. That includes the full journey: register, confirm by email, sign in, edit profile, sign out, reset password. Nothing touches the hosted Supabase project, and no real emails are sent.

Real keys must never be committed.

## Browser tests (Playwright)

- `tests/e2e/guards.spec.ts` covers redirects, server-side validation and safe redirects. It needs no database, so it runs anywhere and checks a mobile viewport too.
- `tests/e2e/auth-flow.spec.ts` is the full sign-up and password-reset journey. It needs the local Supabase stack and its inbox (`MAILPIT_URL`), so it is skipped elsewhere and **required** in CI.

Run them locally after a build:

```bash
npm run build
npm run test:e2e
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
