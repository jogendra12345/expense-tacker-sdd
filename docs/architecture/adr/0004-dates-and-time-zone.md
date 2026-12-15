# ADR-0004: Dates and time zone: calendar dates, UTC moments, one IST clock module
Status: Accepted        Date: 2026-12-15
## Context
- "Today" and "this month" are in Indian Standard Time (IST) for every user, wherever they are (BR-017).
- An expense date cannot be after today in IST (EXP-001, EXP-005, BR-013).
- "This month" drives the monthly totals (RPT-001, BUD-003), the default report range (RPT-002) and once-per-month alerts (ALR-001..003, BR-009).
- Filters and reports use date ranges, and a start after the end is an error (EXP-003, RPT-002).
- Some rules measure exact time spans: invite links expire after 7 days (FAM-002, BR-012, NFR-PR2), failed sign-ins are counted over 15 minutes and sessions last 30 days (NFR-S3).
- ADR-0002 runs the app and database in UTC (Vercel, Supabase). Between 00:00 and 05:30 IST, the server's own "today" is still yesterday, so `new Date()` or SQL `CURRENT_DATE` would give the wrong date, and the wrong month at every month end.
- ADR-0001 already requires `DATE` values to be passed as `YYYY-MM-DD` strings, not JavaScript `Date` objects.

## Options
1. **Calendar dates as `DATE`, exact moments as `timestamptz`, one IST clock module, no library.**
   - Pros: no dependency; `YYYY-MM-DD` strings compare correctly; indexes on `(family_id, date)` work directly; easy to test with a fake clock.
   - Cons: a small module we write and test; needs discipline (never use `new Date()` for calendar logic).
2. **Same as 1, but using a date library (date-fns-tz, or a Temporal polyfill).**
   - Pros: ready-made time-zone helpers; Temporal is the long-term standard.
   - Cons: an extra dependency (NFR-S4) for three functions in a zone with a fixed offset and no daylight saving; library `Date` objects can bring back the UTC confusion.
3. **Store the expense as a `timestamptz` moment and convert with `AT TIME ZONE 'Asia/Kolkata'` in queries.**
   - Pros: keeps an exact moment.
   - Cons: users choose a date, not a time (EXP-001); the conversion is needed in every query and is easy to forget; indexes must be built on that conversion.

## Decision
Option 1.
- **Calendar dates:** the expense date is a PostgreSQL `DATE`, passed everywhere as a `'YYYY-MM-DD'` string. Months are `'YYYY-MM'` strings (e.g. for alert records, ALR-*).
- **Exact moments:** creation times, invite creation, session expiry and failed sign-in times are `timestamptz`, stored in UTC. Spans are measured between moments:
  - an invite is valid while `now - created_at < 168 hours` (FAM-002, BR-012). Exactly 168 hours or more is not valid;
  - failed sign-ins are counted over the last 15 minutes (NFR-S3);
  - a session expires 30 × 24 hours after it is created (NFR-S3).
- **One IST clock module** is the only source of "now" and "today":
  - `now()` returns the current moment and can be replaced in tests;
  - `todayIst()` returns today's IST date as `'YYYY-MM-DD'`, using `Intl.DateTimeFormat` with `timeZone: 'Asia/Kolkata'`;
  - `currentMonthIst()` returns the IST month as `'YYYY-MM'`;
  - `monthRange('YYYY-MM')` returns the 1st of that month and the 1st of the next, for `date >= start AND date < next`.
- **Rules:**
  - "Today" is always worked out on the server, never from the browser's clock. The browser date picker gets its default value and its latest allowed date from the server.
  - Calendar logic never uses `new Date()`, `Date.now()`, or SQL `CURRENT_DATE` / `now()` for dates. The app passes dates into queries. Using `now()` for `timestamptz` defaults like `created_at` is fine.
  - Date checks (EXP-001 future date, EXP-003 start after end) compare `'YYYY-MM-DD'` strings.
- **Tests:** the clock module has unit tests with a fake clock just before and after 18:30 UTC (midnight IST), on the last and first day of a month, and across a year end.

## Consequences
- Easier:
  - One place holds all time-zone logic, and it needs no dependency.
  - Date and range checks are simple string comparisons.
  - Indexes work on the plain `date` column.
  - Tests set the clock rather than waiting for real midnight.
- Harder:
  - Everyone must use the clock module; a lint rule or code review must catch `new Date()` used for calendar logic.
  - If the product ever lets each user pick their own time zone, this module and BR-017 would change together.
- Later ADRs build on this one:
  - authentication: session expiry and throttling windows;
  - invite tokens: the 168-hour expiry;
  - alert evaluation: once per member per `'YYYY-MM'`;
  - totals and reports: `monthRange`.

## Affects
- Requirements:
  - BR-009, BR-012, BR-013, BR-017;
  - EXP-001, EXP-003, EXP-005;
  - FAM-002, FAM-003;
  - BUD-002, BUD-003;
  - ALR-001, ALR-002, ALR-003;
  - RPT-001, RPT-002;
  - NFR-S3, NFR-PR2.
- Specs: none exist yet. When written, these must use the IST clock rules: specs/expenses/spec.md, specs/family/spec.md (invite expiry: 168 hours), specs/auth/spec.md (session and throttle windows), specs/budget/spec.md, specs/alerts/spec.md, specs/reports/spec.md.
- PRD wording: FAM-002 says "7 days"; this ADR defines it as 168 hours from creation, as the user confirmed on 2026-12-15.
