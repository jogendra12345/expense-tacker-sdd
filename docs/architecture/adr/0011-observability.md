# ADR-0011: Observability: our own metrics table, safe-field logs, external uptime monitor
Status: Accepted        Date: 2026-12-15
## Context
- **NFR-P1:** saving an expense and seeing the updated monthly total (RPT-001) takes under 1 s at p95. It is measured from production timing data and reviewed weekly.
- **NFR-P2:** main pages (expense list, family view, report) reach LCP under 2.5 s at p75. It is measured by real-user monitoring in production and reviewed weekly.
- **NFR-A1:** 99.5% uptime per month. It is checked by an external monitor hitting a health endpoint every minute, with a monthly report.
- **NFR-B1:** the backup job alerts on failure (covered by ADR-0002).
- **NFR-S2:** logs never contain passwords. ADR-0002 adds: no personal data in logs (emails, names, amounts, notes), and whether all data must stay in India is still [NEEDS CLARIFICATION].
- No ready-made tool measures "Save pressed → new total on screen", so the NFR-P1 timing needs our own code whatever we choose.
- Earlier ADRs: Vercel and Supabase in Mumbai (ADR-0002); family gateway (ADR-0005); session checks (ADR-0006); totals re-render after a save (ADR-0010).

## Options
1. **Vercel's built-in tools** (Speed Insights for LCP, Vercel logs and observability, custom events for NFR-P1).
   - Pros: almost no setup; ready-made LCP p75 dashboards.
   - Cons: data sits with Vercel, possibly outside India; retention and custom metrics depend on the plan; p95 for our custom timing may not be available there.
2. **Our own small metrics table, plus Vercel logs for errors.**
   - Pros: measures exactly what NFR-P1 and NFR-P2 ask; data stays in our Mumbai database; no new vendor or cost.
   - Cons: about 50 lines of our own code; SQL queries instead of dashboards; small extra database writes.
3. **A full monitoring service (e.g. Sentry, Grafana Cloud, Datadog).**
   - Pros: error tracking, dashboards, alerts and real-user monitoring in one place.
   - Cons: data goes to a third party outside India; needs scrubbing set up; its browser script adds page weight against NFR-P2; ongoing cost; more than this app needs.

## Decision
Option 2: **our own metrics table, safe-field logs and an external uptime monitor.**
- **Metrics collection (NFR-P1, NFR-P2):**
  - **LCP:** the browser reports LCP with Next.js `useReportWebVitals` on the main pages (expense list, family view, report).
  - **Save → total:** when the member presses Save on an expense, the browser records the time. When the re-rendered page shows the new totals (ADR-0010), it records the gap in milliseconds.
  - Both go to `POST /api/metrics`.
  - The endpoint:
    - accepts only requests with a valid session (ADR-0006), but does not store who sent them;
    - accepts only known metric names (`lcp`, `save_to_total`) and values from 0 to 60,000 ms, and drops anything else;
    - stores rows in `perf_samples(id, metric, value_ms, route, recorded_at)`, with no user ID, family ID or other personal data.
  - Sending a metric never blocks or slows the page: the browser uses `navigator.sendBeacon` and ignores failures.
- **Weekly review:**
  - A saved SQL query gives p75 LCP per route and p95 `save_to_total` for the last 7 days, using `percentile_cont`.
  - The result is compared against NFR-P1 (< 1000 ms) and NFR-P2 (< 2500 ms) and recorded.
- **Retention:** `perf_samples` rows older than 90 days are deleted by the nightly backup job (ADR-0002) before it takes the dump.
- **Logs (NFR-S2, ADR-0002):**
  - All server logging goes through one small logger. It accepts only these fields: request ID, route, HTTP status, duration in ms, error type and error message. Error messages must not include user input.
  - It never logs passwords, tokens, emails, names, amounts, notes, IP addresses, or user or family IDs (the user decided no user IDs on 2026-12-15).
  - Logs go to Vercel's logs. Debugging relies on request IDs.
  - A request ID is created for every request and sent back in a response header, so a member's report can be matched to log lines.
  - Direct `console.log` in app code is blocked by a lint rule, except inside the logger.
- **Health and uptime (NFR-A1):**
  - `GET /api/health` runs `SELECT 1` against the database. It returns 200 when that works and 503 otherwise. It reveals no other details and is never cached.
  - An external uptime service checks it every minute and alerts the maintainers when it fails. The service's monthly uptime report is the NFR-A1 record.
  - The vendor is chosen at setup. It must offer 1-minute checks, which may need a paid plan.
- **Backup alerts (NFR-B1):** unchanged from ADR-0002.
- **Tests:**
  - The metrics endpoint rejects requests without a session, unknown metric names and out-of-range values.
  - Stored rows contain no user or family IDs.
  - The logger drops any field not on the allowed list, and a sign-in or sign-up request never logs the password or email (NFR-S2).
  - The health endpoint returns 503 when the database is unreachable.
  - The weekly query returns the right p75 and p95 for known sample data.

## Consequences
- Easier:
  - NFR-P1 and NFR-P2 are measured exactly as written.
  - Metrics and logs contain no personal data.
  - Metrics stay in our own database in India.
  - No extra vendor except the uptime monitor.
- Harder:
  - No dashboards: the weekly review means running a query and recording the result.
  - Without user IDs in logs, tracing a single member's problem needs the request ID from their browser.
  - No automatic error alerts beyond the uptime monitor and the backup job. Errors are seen in Vercel's logs during the weekly review, or when a member reports them.
  - One small database write per main page view and per expense save, which the NFR-P3 load test must include.
  - Real-user data comes only from signed-in pages, which are the main pages NFR-P2 names.

## Affects
- Requirements: NFR-P1, NFR-P2, NFR-P3, NFR-A1, NFR-B1, NFR-S2; RPT-001 (save → total timing); AUTH-001, AUTH-002 (no passwords or emails in logs).
- Specs: none exist yet. These are cross-cutting rules, not user-visible behaviour. The logging rules apply to every spec's implementation. specs/expenses/spec.md must mention the save → total timing hook when the save flow is specified.
