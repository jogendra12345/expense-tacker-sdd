# ADR-0010: Totals and report computation: SQL aggregation on demand
Status: Accepted        Date: 2026-12-15
## Context
- **RPT-001:**
  - Every screen shows the member's own total and the family's total for this month.
  - The member who saves an expense sees both totals update in under 1 s, without a manual refresh (NFR-P1).
  - Other members see the change on their next page load; no live updates.
- **BUD-003:** the family view shows the monthly budget, the family's total spent this month, and the amount left.
- **RPT-002:**
  - The family's total per category for this month by default, or for a chosen date range, with the EXP-003 and EXP-004 filters applied.
  - Shown as a pie chart and a bar chart, or "No expenses for this period" when there are none.
- **EXP-003, EXP-004, FAM-004:** the family view lists expenses filtered by date range, category, payment method, member and amount.
- The alert check uses the same monthly family total (ADR-0009).
- **Speed:** API p95 under 500 ms at 100 concurrent users (NFR-P3), and LCP under 2.5 s at p75 (NFR-P2).
- **Earlier ADRs:**
  - Amounts are in paise (ADR-0003); months come from the clock module (ADR-0004).
  - All queries go through the family gateway (ADR-0005).
  - No framework caching on these pages (ADR-0001).
  - Account deletion removes rows immediately through cascades (ADR-0008).
- FAM-004 does not say for which period the family view lists expenses. An unbounded list would grow to thousands of rows over the years and put NFR-P2 at risk.

## Options
1. **SQL aggregation on demand.** `SUM … GROUP BY` over the expenses table, indexed on `(family_id, date)`, run each time a page needs it.
   - Pros: always correct after edits, deletions, date or category changes and account deletion; no extra tables; any date range or filter works; milliseconds at family scale.
   - Cons: the work is repeated on every page load; would need a rethink at very large scale.
2. **Running totals in a separate table, updated on every write.**
   - Pros: reading a total is instant.
   - Cons: every save, edit, delete and cascade must update it, and a missed path means wrong totals; database cascades would need triggers; any-range filtered reports still need option 1.
3. **Materialized view refreshed on a schedule.**
   - Cons: stale data breaks RPT-001; needs a scheduled job.

## Decision
Option 1: **SQL aggregation on demand.**
- **Index:** `expenses (family_id, date)`. Category, member, payment method and amount filters are applied on top of the date range.
- **Monthly totals (RPT-001, BUD-003, ALR-*):** one query returns both totals for `monthRange(currentMonthIst())`:
  - family total: `SUM(amount_paise)`;
  - own total: `SUM(amount_paise) FILTER (WHERE user_id = $userId)`;
  - both use `COALESCE(…, 0)`, so a month with no expenses gives ₹0.
  - Amount left = budget − family total, in paise. It can be negative when over budget.
  - The alert check (ADR-0009) reuses this function.
- **Category report (RPT-002):**
  - `SUM(amount_paise) … GROUP BY category_id`, joined to categories for the names.
  - Uses the same filter function as the family view, so the report and the list always match.
  - The default range is this IST month.
  - No rows → the page shows "No expenses for this period" instead of the charts.
  - The server sends the summed rows to the browser, which draws the pie and bar charts. The chart library is not an architecture decision.
- **Family view list (FAM-004, EXP-003, EXP-004):**
  - By default it shows **this IST month's** expenses, newest date first. The user chose this on 2026-12-15.
  - Any date range the member sets replaces the default. Clearing the filters (EXP-003) returns to this month.
  - This default is new behaviour: FAM-004 and EXP-003 must be updated through /change before it is built.
- **One filter function:** a single function in the data layer turns filters into the SQL `WHERE` clause (family scope, date range, categories, payment method, member, amount limits). The list and the report both use it.
- **Freshness (RPT-001, NFR-P1):**
  - After the member saves, edits or deletes an expense, the server action re-renders the current page, so the new totals appear without a manual refresh.
  - No caching layer (ADR-0001).
  - Other members get fresh numbers on their next page load.
- **Tests:**
  - Totals are correct after save, edit (amount, date and category changes) and delete.
  - Own and family totals differ correctly.
  - A month with no expenses shows ₹0.
  - Amount left is negative when over budget.
  - The report matches the filtered list.
  - An empty period shows the "No expenses" message.
  - The first and last day of the month count in the right month (fake clock, ADR-0004).
  - A deleted member's expenses drop out at once (ADR-0008).
  - Another family's expenses never count (ADR-0005).
  - The save-to-total end-to-end time is under 1 s (NFR-P1).

## Consequences
- Easier:
  - Totals, alerts, list and report all come from one source of truth: the expenses table.
  - No extra state to keep in step.
  - Any new filter only needs adding to the one filter function.
- Harder:
  - Every signed-in page runs at least one aggregate query. That is fine at family scale but must be watched in the NFR-P3 load test.
  - If a family's data ever grows very large, we may need pre-computed totals; that would be a new ADR.
  - Defaulting the family view to this month changes FAM-004 and EXP-003 and needs /change.

## Affects
- Requirements: RPT-001, RPT-002; BUD-003; FAM-004 (default to this month, needs /change); EXP-003 (clearing filters returns to this month, needs /change); EXP-004; ALR-001, ALR-002, ALR-003; AUTH-004; NFR-P1, NFR-P2, NFR-P3, NFR-PR1.
- Specs: none exist yet. When written: specs/reports/spec.md (totals, category report, empty period message), specs/family/spec.md (family view defaults to this month), specs/expenses/spec.md (filters, clear returns to this month), specs/budget/spec.md (amount left can be negative).
- PRD: docs/product/prd.md FAM-004 and EXP-003 need the "defaults to this month" behaviour added through /change.
