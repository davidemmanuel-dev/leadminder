# Roadmap

Each milestone ends with lint, typecheck, build and relevant tests passing; a short manual test script; updated docs; and a commit or pull request for owner review.

| # | Milestone | Status |
|---|---|---|
| M0 | Safeguard and hygiene: code in Git, README, `.env.example`, metadata, docs | Done |
| M1 | Tooling and CI: Supabase CLI and migrations folder, Vitest, GitHub Actions | Done |
| M2 | Authentication complete: confirm callback, login, logout, password reset, protected area, server-side validation, Playwright tests (SMTP and dashboard settings: owner action) | Done |
| M3 | Workspace foundation: schema, RLS, membership functions, onboarding, invitations, **pgTAP isolation suite** | Done (applied to the development project on 2026-12-14) |
| M4 | Contacts: table, RLS, isolation tests, list with search, filter and pages, add, edit, delete, call/WhatsApp/email links | Done (applied to the development project on 2026-12-14) |
| M5 | Deals and pipeline: table, RLS, isolation tests, board and list views, add, edit, move, win/lose, delete, deals on the contact page | Done (applied to the development project on 2026-12-23) |
| M6 | Follow-ups and Today view: table, RLS, isolation tests, finish-and-plan-next with undo, history on the client page; new look (light and dark), phone navigation, plain wording | Done (applied to the development project on 2026-12-23) |
| Step 3 | New look on every screen, WhatsApp with ready-made messages, client history, import from a spreadsheet, morning summary email (design: `docs/superpowers/specs/2026-12-23-step-3-design.md`) | Done and merged, except the morning email: its function and the Resend account (owner decision) are still to do |
| Look | Black-and-white look: black side bar and figures on computers, figures on phones, Lucide icons, animations (PR #15) | Done |
| M7 | Contact profile and activity history | Done (applied to the development project on 2026-12-24) |
| M8 | Dashboard: figures on Today (open pipeline, won this month, late follow-ups, new leads this week, quotes waiting) and Quotations (waiting, past their date, not sent yet), each with an empty state, from one database function `workspace_figures` | Built on `feature/dashboard-figures`, waiting for owner OK (new migration `20261227120000_workspace_figures.sql`, not applied to any hosted project) |
| M9 | Business settings (name, contact details, address, logo, currency, time zone) | Done (applied to the development project on 2026-12-24) |
| M10 | Quotations | Done (applied to the development project on 2026-12-24) |
| M11 | CSV export, account deletion and business deletion | Done (applied to the development project on 2026-12-24) |
| M12 | Polish: accessibility, mobile, loading and error states, performance; Settings and Profile in sections, PDF downloads, Help page, page tips, first-time tour | Done (merged in PR #24; no database change) |
| M13 | Launch readiness: production project, backups, monitoring, legal, pricing | In progress (`docs/launch.md`) |

## Actions that always need owner approval

Production deployments; database migrations on production; destructive migrations anywhere; paid services or plan upgrades; billing changes; deleting data; irreversible Git operations.
