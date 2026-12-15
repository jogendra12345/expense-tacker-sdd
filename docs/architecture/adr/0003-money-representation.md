# ADR-0003: Money representation: integer paise
Status: Accepted        Date: 2026-12-15
## Context
Every money rule in the PRD must be exact:
- Currency is INR only (BR-001).
- An expense amount is above ₹0, at most ₹10,00,000, with at most 2 decimal places (EXP-001, EXP-005, BR-013).
- The budget is a whole number of rupees above ₹0, default ₹1,00,000 (BUD-001, BUD-002, BR-006, BR-007).
- Totals and "amount left" (RPT-001, RPT-002, BUD-003), the 80% alert at ≥ 80% (ALR-001), the over-budget alert at strictly over (ALR-002, ALR-003), and the amount filter (EXP-004) all compare or sum amounts.
JavaScript decimal numbers are not exact (`0.1 + 0.2 !== 0.3`, `0.29 * 100` is `28.999…`). A rounding error at a threshold would fire an alert at the wrong moment. ADR-0001 chose TypeScript, PostgreSQL and Drizzle, so the choice must work in all three.

## Options
1. **Integer paise everywhere.** PostgreSQL `bigint` columns hold paise. Drizzle reads them as JavaScript numbers. Text input is parsed to paise without decimal arithmetic.
   - Pros: all sums and comparisons are exact with plain integer arithmetic; no extra library; easy to test.
   - Cons: raw values are in paise (`12340` is ₹123.40); every input and display point must use the shared helpers.
2. **PostgreSQL `numeric(12,2)` with a decimal library (e.g. big.js) in the app.**
   - Pros: exact; values in the database are easy to read; the database enforces 2 decimal places.
   - Cons: every calculation must use the library's methods, and one plain `+` brings rounding errors back; one more dependency; Drizzle returns strings, so more converting at each layer.
3. **Rejected:** JavaScript decimals (floats), because they aren't exact; PostgreSQL's `money` type, because its output depends on locale and PostgreSQL's docs advise against it.

## Decision
Option 1: **integer paise.**
- **Storage:** every money column is a PostgreSQL `bigint` holding paise, with a `_paise` name suffix (e.g. `amount_paise`, `budget_paise`). The budget is also stored in paise, so all comparisons use one unit. There is no currency column (BR-001).
- **Database checks:** `amount_paise > 0 AND amount_paise <= 100000000` (₹10,00,000), and `budget_paise > 0 AND budget_paise % 100 = 0` (whole rupees). The app also validates these and shows clear messages (EXP-001, BUD-002).
- **In code:** amounts are JavaScript `number` values holding whole paise. Every value we'll have is far below the largest exact integer (2^53). Code must never divide money or multiply it by a decimal.
- **One money module** holds all conversion and comparison, and has full unit tests:
  - *Parse:* turns user text into paise by working on the string (`"123.4"` → `12340`). It rejects empty input, non-numbers, more than 2 decimal places, zero or below, and anything over the maximum. The budget parser also rejects anything that isn't whole rupees.
  - *Format:* turns paise into display text with `Intl.NumberFormat('en-IN', { style: 'currency', currency: 'INR' })` (`10000000` → `₹1,00,000.00`).
  - *Thresholds:* "reached 80%" is `spent * 5 >= budget * 4` (ALR-001); "over budget" is `spent > budget` (ALR-002).
- **Filters:** amount limits (EXP-004) are parsed with the same parser before they are compared.

## Consequences
- Easier: exact totals, alerts and filters with no extra library; strong checks in both the database and the app; the threshold logic is two integer expressions that are easy to test.
- Harder: people reading raw data or logs must remember that values are paise; any new money field must use the `_paise` suffix and the shared module (we check this in code review); CSV export (out of scope) would need to convert back to rupees.
- Later ADRs build on this one: alert evaluation (uses the threshold helpers) and totals and reports (sums are in paise and formatted only for display).

## Affects
- Requirements: BR-001, BR-006, BR-007, BR-013; EXP-001, EXP-004, EXP-005; BUD-001, BUD-002, BUD-003; ALR-001, ALR-002, ALR-003; RPT-001, RPT-002.
- Specs: none exist yet. When they are written, these must use paise and the shared money rules: specs/expenses/spec.md, specs/budget/spec.md, specs/alerts/spec.md, specs/reports/spec.md.
