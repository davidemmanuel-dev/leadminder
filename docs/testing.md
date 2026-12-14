# Testing

No process can promise zero bugs. These layers catch different kinds of mistakes early, and each runs automatically in CI.

| Layer | Tool | Catches | Where | Status |
|---|---|---|---|---|
| Lint | ESLint | Risky patterns and React/Next.js mistakes | `npm run lint` | Active |
| Types | TypeScript (`next typegen && tsc`) | Wrong data shapes, typos, missing fields | `npm run typecheck` | Active |
| Unit | Vitest | Logic errors in plain TypeScript (validation, formatting, dates) | `tests/unit/`, `npm test` | Active |
| Database security | pgTAP via `supabase test db` | Row Level Security holes; one workspace seeing another's data | `supabase/tests/` | From Milestone 3 |
| End-to-end | Playwright | Broken user journeys in a real browser (sign up, add contact, …) | `tests/e2e/` | From Milestone 2 |
| Build | `next build` | Anything that would fail to deploy | `npm run build` | Active |

## Continuous integration

`.github/workflows/ci.yml` runs lint, typecheck, unit tests and build on every pull request and on every push to `main`. A pull request should not be merged while CI is red.

CI uses placeholder Supabase values. The build does not connect to Supabase, and real keys must never be committed.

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
