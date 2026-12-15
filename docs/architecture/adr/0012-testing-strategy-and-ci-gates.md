# ADR-0012: Testing strategy and CI gates: per-PR checks plus a staging gate before release
Status: Accepted        Date: 2026-12-15
## Context
- **CLAUDE.md:** write the failing test first; test names include the requirement ID; show the test command and its output before saying "done".
- **The repo today:** `.github/workflows/ci.yml` runs only the spec-check job, which must stay. The PR template asks for green CI and a test per requirement ID.
- **What the NFRs say about where checks run:**
  - every change: cross-family tests for every endpoint (NFR-PR1);
  - every PR: gitleaks (NFR-S2);
  - in CI, with release blocked on high or critical findings: ZAP baseline and `npm audit` (NFR-S4);
  - automated tests: NFR-S3, NFR-S5, NFR-PR2, NFR-PR4;
  - in CI: Playwright on the latest 2 versions of Chrome, Edge, Firefox and Safari (desktop), plus Chrome on Android and Safari on iOS, at 360 px width (NFR-C1);
  - every release, in a fixed test environment: browser E2E timing (NFR-P1);
  - in CI, as an early warning: Lighthouse with 4G throttling and seeded data (NFR-P2);
  - before each release: k6 load test with 100 concurrent users (NFR-P3);
  - CI smoke test: HTTPS headers and redirect, plus SSL Labs grade A (NFR-S1).
- **Earlier ADRs:**
  - Integration tests need a real PostgreSQL (ADR-0001).
  - Hosting is Vercel and Supabase (ADR-0002).
  - Time-based tests use the fake clock (ADR-0004).
  - ADRs 0003 and 0005–0011 each list the tests they need.

## Options
1. **Per-PR checks inside the CI job, plus a staging gate before release.**
   - Pros: every "every change" NFR runs per PR without shared state; PRs cannot break each other's data; load and timing checks run on real hosting.
   - Cons: a second Supabase project costs extra; production deploys become a release workflow instead of automatic; the PR pipeline is slower (about 10–15 minutes).
2. **Every check against a Vercel preview per PR, sharing one staging database.**
   - Pros: every test runs on real hosting.
   - Cons: PRs share one database, so migrations and data clash and tests become flaky; CI needs staging database secrets; slower and harder to debug.
3. **Unit and integration tests per PR; E2E, security and performance checks by hand before release.**
   - Pros: fast PRs; least setup.
   - Cons: breaks the NFRs that require checks on every change or in CI (NFR-PR1, NFR-S2, NFR-S4, NFR-C1); manual steps get skipped.

## Decision
Option 1: **per-PR checks inside the CI job, plus a staging gate before release.**
- **Test tools:** Vitest (unit and integration), Playwright (end-to-end), k6 (load), OWASP ZAP baseline (security), Lighthouse CI (page speed), gitleaks (secrets), `npm audit` (dependencies).
- **Test naming:** every test for a requirement starts with its ID, e.g. `EXP-001: refuses an amount of ₹0`. NFR tests use the NFR ID, e.g. `NFR-PR1: …`.
- **On every PR (blocking; all must pass before merge):**
  1. The existing spec check (unchanged).
  2. Lint and TypeScript type check. This includes the lint rules from ADR-0005 (database client only in the data layer) and ADR-0011 (no `console.log` outside the logger).
  3. Vitest unit tests, including the money module (ADR-0003) and the clock module with the fake clock (ADR-0004).
  4. Vitest integration tests against a **PostgreSQL service container** in the GitHub Actions job, with migrations applied. They include:
     - the cross-family suite for every server action and route (NFR-PR1, ADR-0005);
     - the auth suite (NFR-S2, NFR-S3, NFR-S5, ADR-0006);
     - invites (NFR-PR2, ADR-0007);
     - account deletion, including the all-tables check (NFR-PR4, ADR-0008);
     - alerts (ADR-0009) and totals (ADR-0010).
  5. The app is built and started in the job (`next build && next start`) against the same PostgreSQL, with seeded test data. Then:
     - **Playwright** runs on Chromium, Microsoft Edge, Firefox, WebKit, a Pixel emulation and an iPhone emulation, each at 360 px width as well as desktop width (NFR-C1);
     - **ZAP baseline** scans the running app; high or critical findings fail the PR (NFR-S4);
     - **Lighthouse CI** runs with 4G throttling on the expense list, family view and report pages and warns if LCP is 2.5 s or more (NFR-P2, early warning).
  6. **gitleaks** scans the PR (NFR-S2).
  7. **`npm audit --audit-level=high`** fails on high or critical findings (NFR-S4).
- **Staging environment:**
  - A Vercel preview environment linked to a **second Supabase project** (staging), in Mumbai like production, holding only seeded test data and never real user data.
  - Every merge to `main` deploys there automatically.
- **Release gate (before each production release):** a release workflow, started by pushing a version tag, runs against staging:
  1. **k6** with 100 concurrent users on the main pages and server actions; p95 must be under 500 ms (NFR-P3).
  2. The **NFR-P1 timing test**: Playwright saves an expense and measures until the new total appears; p95 over 20 runs must be under 1 s.
  3. The **NFR-S1 smoke test**: HTTP redirects to HTTPS, HSTS is present, and TLS 1.2 or newer is used.
  4. **Manual real-device check (NFR-C1):** before each release, a maintainer checks the main flows on a real iPhone (Safari) and on a Mac (Safari), and records the result in the release notes. Main flows: sign in, record an expense, family view with filters, report, budget alert. The user chose this on 2026-12-15 instead of a paid device cloud.
  - Production is promoted only when all four pass. Vercel's automatic production deploys are turned off.
- **After each production release:** the NFR-S1 smoke test runs again against the production domain.
- **Manual checks on a schedule (outside CI):**
  - SSL Labs grade A at setup and after any domain or TLS change (NFR-S1).
  - Encryption settings check every quarter (NFR-PR3).
  - Restore drill every quarter (NFR-B2, ADR-0002, ADR-0008).
  - Weekly metrics review (NFR-P1, NFR-P2, ADR-0011).
  - Monthly uptime report (NFR-A1).

## Consequences
- Easier:
  - Every per-change NFR is enforced before merge.
  - Each PR's tests use their own database, so there is no shared state or flakiness from other PRs.
  - Load and timing checks run on the real hosting setup.
  - Requirement IDs in test names make it easy to see which requirements have tests.
- Harder:
  - A second Supabase project costs extra; check current pricing.
  - Production releases need a version tag and a manual real-device check, so releases are a deliberate step.
  - The PR pipeline is slower (about 10–15 minutes, mostly Playwright on six browser setups).
  - WebKit and emulation in CI can miss real-Safari bugs between releases; the manual check catches them only at release time.
  - Staging needs seed data kept in step with migrations.

## Affects
- Requirements: every requirement ID, through its tests; NFR-P1, NFR-P2, NFR-P3, NFR-S1, NFR-S2, NFR-S3, NFR-S4, NFR-S5, NFR-PR1, NFR-PR2, NFR-PR3, NFR-PR4, NFR-A1, NFR-B2, NFR-C1.
- Specs: none exist yet. Every spec's scenarios become tests named with their requirement IDs.
- Repo:
  - .github/workflows/ci.yml must gain the per-PR jobs above when the app is created; the spec-check job stays as it is.
  - A new release workflow is needed for the staging gate.
  - .github/pull_request_template.md should add "cross-family test for each new endpoint" (ADR-0005).
  - CLAUDE.md's "Commands" section should be filled in when the app exists.
