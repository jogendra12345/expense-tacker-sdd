# ADR-0001: Tech stack: Next.js full stack (TypeScript) + PostgreSQL + Drizzle ORM
Status: Accepted        Date: 2026-12-15
## Context
We need one stack for the whole web app before any spec or code. It covers three linked choices: one app or a separate front end and API, the language and framework, and the database with its data-access layer. Hosting is decided in a later ADR.
- Speed: saving an expense and seeing the new monthly total under 1 s at p95 (RPT-001, NFR-P1); main pages reach LCP under 2.5 s at p75 on 4G (NFR-P2); API p95 under 500 ms with 100 concurrent users (NFR-P3).
- Data rules: deleting an account removes its expenses, and the last member's deletion removes the family (AUTH-004, BR-018, NFR-PR4); category names are unique per member ignoring case (CAT-002, BR-016); every query is limited to the user's family (NFR-PR1, FAM-004, BR-010).
- Reports, totals and filters need sums by category and date range (RPT-001, RPT-002, EXP-003, EXP-004, BUD-003, ALR-001..003).
- "Today" and "this month" use IST (BR-017, EXP-001).
- Tooling already assumed: npm, Vitest and `npm audit` (CLAUDE.md, NFR-S4), and cross-browser Playwright tests (NFR-C1).
- Small scale and 99.5% uptime (NFR-P3, NFR-A1).

## Options
1. **Next.js full stack (TypeScript) + PostgreSQL + Drizzle.** One deployable with server-rendered React pages and server code.
   - Pros: server rendering helps meet NFR-P2 and shows totals at once (RPT-001); one deployable is simple to run (NFR-A1); matches npm, Vitest and Playwright (NFR-S4, NFR-C1); PostgreSQL gives foreign-key cascades, case-insensitive unique indexes and SQL aggregation; Drizzle stays close to SQL and can return `DATE` columns as strings, which avoids timezone bugs (BR-017).
   - Cons: Next.js has many concepts to learn (server components, caching, server actions), and its caching can show stale totals; we build sign-in and sessions ourselves; family scoping must also cover server actions, not only API routes.
2. **React single-page app (Vite) + Node API (Fastify) + PostgreSQL + Drizzle.**
   - Pros: a clear REST API makes cross-family endpoint tests (NFR-PR1) and load tests (NFR-P3) simple.
   - Cons: two deployables, plus cross-origin or proxy setup and cookie handling (NFR-S1, NFR-S3); rendering in the browser makes NFR-P2 harder on 4G; more glue code.
3. **Django (Python), server-rendered + PostgreSQL.**
   - Pros: sign-in, sessions, Argon2, CSRF protection, ORM and migrations come built in (AUTH-*, NFR-S2, NFR-S3); fast HTML pages.
   - Cons: breaks the npm and Vitest conventions in CLAUDE.md and NFR-S4; filters and charts (EXP-003, EXP-004, RPT-002) still need a JavaScript build.

## Decision
Option 1: **TypeScript, Next.js (App Router) with React, PostgreSQL, Drizzle ORM with Drizzle migrations**, built and deployed as one app.
Why: it meets the speed targets (NFR-P1, NFR-P2) with one deployable, fits the tooling the repo and NFRs already assume, and PostgreSQL covers every data rule in the PRD.
Rules that come with this choice:
- Pages and handlers that show totals, budgets, alerts or reports must not use framework caching, so data is always fresh (RPT-001, BUD-003, ALR-*).
- Every read and write, including server actions, goes through one data-access layer that limits it to the signed-in user's family and user (NFR-PR1). How we enforce this is decided in a later ADR.
- `DATE` columns are read and written as strings (`YYYY-MM-DD`), not JavaScript `Date` objects (BR-017).
- Tests use Vitest for unit and integration tests and Playwright for end-to-end tests.

## Consequences
- Easier: one codebase and one deployable; fast pages from server rendering; SQL aggregation for totals and reports; strong data rules enforced by the database.
- Harder: the team must learn Next.js caching and server actions; we build email/password sign-in and sessions ourselves (decided in the auth ADR); integration tests need a real PostgreSQL instance (local or in a container); with no REST API, cross-family tests must also call server actions directly.
- Later ADRs build on this one: hosting (which must support Next.js and managed PostgreSQL), money format, dates and time zone, family isolation, authentication.

## Affects
- Requirements: all of them, because the stack carries every feature. Most directly: RPT-001, RPT-002, EXP-001, EXP-003, EXP-004, BUD-003, ALR-001..003, AUTH-001..004, FAM-004, CAT-002, BR-016, BR-017, BR-018; NFR-P1, NFR-P2, NFR-P3, NFR-S4, NFR-C1, NFR-A1, NFR-PR1, NFR-PR4.
- Specs: none exist yet. Future specs will be written against this stack: specs/auth/spec.md, specs/family/spec.md, specs/expenses/spec.md, specs/categories/spec.md, specs/budget/spec.md, specs/alerts/spec.md, specs/reports/spec.md.
