# ADR-0009: Budget alert evaluation: check the current state on page load; seen means shown
Status: Accepted        Date: 2026-12-15
## Context
- **ALR-001:** when the family's total spent this month is at least 80% of the monthly budget and not over it, show an in-app alert to each member, once per member per month.
- **ALR-002:**
  - When the total goes strictly over the budget, show an in-app alert to each member, once per member per month.
  - A member who has not seen the 80% alert this month gets only the over-budget alert, and the 80% alert counts as shown.
- **ALR-003:** a budget change re-checks the total against the new budget; an alert already shown to a member this month is not shown again.
- Alerts are in-app only (BR-008); each shows once per month to each member (BR-009).
- Other members do not get live updates; they see changes on their next page load (RPT-001).
- Earlier ADRs:
  - Threshold checks `spent * 5 >= budget * 4` and `spent > budget` (ADR-0003).
  - The month is `currentMonthIst()` (ADR-0004).
  - All data goes through the family gateway (ADR-0005).
  - No background jobs or live push (ADR-0002, RPT-001).
  - No framework caching on pages showing alerts (ADR-0001).

## Options
1. **Check the current state on page load, per member.**
   - How: work out the level (none, 80%, over) from this month's family total and the current budget; show any level the member has not had yet; record it in `alert_shown`.
   - Pros: one table and one check in one place; budget changes need no extra code (ALR-003); reuses the totals query; the member who saved the expense sees the alert at once.
   - Cons: if spending crosses a threshold and drops back below before a member next loads a page, that member never sees the alert; one aggregate query per page load.
2. **Record an event when the family crosses a threshold; show events to members later.**
   - Pros: every member sees an alert once it has happened, even if spending later drops.
   - Cons: two tables; the check must be wired into every write path (expense save, edit, delete, budget change), and missing one is a bug; more tests.
3. **Background job or push notifications.**
   - Cons: goes against in-app only, no live updates and no background jobs. Rejected.

## Decision
Option 1: **check the current state on page load; an alert counts as seen when it is shown.**
- **Table:** `alert_shown(user_id, family_id, month, kind)`.
  - `month` is `'YYYY-MM'` in IST.
  - `kind` is `'80'` or `'over'`.
  - It has a unique key on `(user_id, month, kind)`.
  - Rows cascade when the user or family is deleted (ADR-0008).
- **The level:** `over` if `spent > budget`; otherwise `80` if `spent * 5 >= budget * 4`; otherwise `none`.
  - `spent` is the family's total for `monthRange(currentMonthIst())` (ADR-0004).
  - `budget` is the current budget (ADR-0003).
- **What to show:**
  - Level `80`: if the member has no `80` row this month, show the 80% alert and insert the `80` row (ALR-001).
  - Level `over`: if the member has no `over` row this month, show only the over-budget alert. Insert the `over` row, and the `80` row too if it is missing (ALR-002).
  - Level `none`, or the row already exists: show nothing.
  - Inserts use `ON CONFLICT DO NOTHING`. If two tabs load at once, the alert is shown in whichever tab's insert actually adds the row.
- **When it runs:**
  - The alert area is part of the shared layout of every signed-in page.
  - After the page has loaded in the browser, the alert area calls one server action (`alerts.claimForCurrentMonth`). That action works out the level, inserts any missing rows and returns the alert to show, if any. Because it runs only from a page the member has actually loaded, Next.js link prefetching cannot mark an alert as shown without the member seeing it.
  - After the member saves an expense or changes the budget, the page re-renders, and the alert area runs the action again. So the member who caused the crossing sees the alert at once.
  - Other members see it on their next page load (RPT-001).
- **Budget changes (ALR-003):** no extra code. The next check uses the new budget, and existing `alert_shown` rows stop repeats.
- **"Seen" means shown:** an alert is recorded as seen when the action returns it for display. There is no dismiss button and no separate "read" step. The user confirmed this reading of ALR-001 and ALR-002 on 2026-12-15.
- **Tests:**
  - 79.99% shows nothing.
  - Exactly 80% shows the 80% alert once; it is not shown again that month.
  - Exactly 100% (not over) still counts as 80%.
  - 100% plus 1 paisa shows only the over-budget alert and records both kinds.
  - A budget raise or cut re-checks against the new budget, and alerts already shown are not shown again.
  - A new month starts fresh (fake clock).
  - Two simultaneous claims show the alert only once.
  - A member of another family is never affected (ADR-0005).

## Consequences
- Easier:
  - One table, one action, one place to test.
  - The thresholds reuse the money helpers (ADR-0003).
  - ALR-003 needs no special handling.
  - No background work.
- Harder:
  - Every signed-in page load makes one extra small request after it loads. The totals query it runs is indexed and cheap at this scale (NFR-P3).
  - The alert appears a moment after the page itself, not inside the first render.
  - Accepted gap: if spending reaches a threshold and then drops below it (an expense is edited or deleted) before a member next loads a page, that member does not see that alert. The member who caused the crossing always sees it.
  - If a member closes the browser before the alert appears, it still counts as shown if the action already returned it.
- Later ADRs build on this one: totals and reports (shared monthly total query).

## Affects
- Requirements: ALR-001, ALR-002, ALR-003; BR-008, BR-009; BUD-002, BUD-003; RPT-001; EXP-001, EXP-005, EXP-006 (writes that change the total); NFR-P1, NFR-P3, NFR-PR1.
- Specs: none exist yet. specs/alerts/spec.md, when written, must define "seen" as "shown", use page-load checks, and state the accepted gap (crossing then dropping back before a member loads a page). It must include the boundary cases at exactly 80% and exactly 100%. specs/budget/spec.md must say a budget change is re-checked at the next page load.
