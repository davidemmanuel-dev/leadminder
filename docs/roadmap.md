# Roadmap

Each milestone ends with lint, typecheck, build and relevant tests passing; a short manual test script; updated docs; and a commit or pull request for owner review.

| # | Milestone | Status |
|---|---|---|
| M0 | Safeguard and hygiene: code in Git, README, `.env.example`, metadata, docs | Done |
| M1 | Tooling and CI: Supabase CLI and migrations folder, Vitest, GitHub Actions | Done |
| M2 | Authentication complete: confirm callback, login, logout, password reset, protected area, server-side validation, Playwright tests (SMTP and dashboard settings: owner action) | Done |
| M3 | Workspace foundation: schema, RLS, membership functions, onboarding, invitations, **pgTAP isolation suite** | Done (applied to the development project on 2026-12-14) |
| M4 | Contacts: table, RLS, isolation tests, list with search, filter and pages, add, edit, delete, call/WhatsApp/email links | Done (applied to the development project on 2026-12-14) |
| M5 | Deals and pipeline: table, RLS, isolation tests, board and list views, add, edit, move, win/lose, delete, deals on the contact page | Built, in review (applied to the development project on 2026-12-23) |
| M6 | Follow-ups and Today view: table, RLS, isolation tests, finish-and-plan-next with undo, history on the client page; new look (light and dark), phone navigation, plain wording | Built, in review (applied to the development project on 2026-12-23) |
| Step 3 | New look on every screen, WhatsApp with ready-made messages, client history, import from a spreadsheet, morning summary email (design: `docs/superpowers/specs/2026-12-23-step-3-design.md`) | Built on `feature/step-3`; migrations applied to the development project on 2026-12-23; the email function and Resend account are still to do |
| M7 | Contact profile and activity history | History built in Step 3; the rest not started |
| M8 | Dashboard | Not started |
| M9 | Business settings (currency, time zone, logo) | Not started |
| M10 | Quotations | Not started |
| M11 | CSV export and account deletion | Not started |
| M12 | Polish: accessibility, mobile, loading and error states, performance | Not started |
| M13 | Launch readiness: production project, backups, monitoring, legal, pricing | Not started |

## Actions that always need owner approval

Production deployments; database migrations on production; destructive migrations anywhere; paid services or plan upgrades; billing changes; deleting data; irreversible Git operations.
