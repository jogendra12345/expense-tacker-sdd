# ADR-0005: Family isolation: scoping in the app's data-access layer
Status: Accepted        Date: 2026-12-15
## Context
- **NFR-PR1:**
  - A user can never read, change or delete another family's data: expenses, categories, budget, alerts, reports or invites.
  - Every query is limited to the signed-in user's family.
  - Inside a family, a member can change or delete only their own expenses and categories.
  - It is checked by a cross-family test for every endpoint.
- The family view shows every member's expenses and nothing from another family (FAM-004, BR-010).
- A member can edit and delete only their own expenses (EXP-005, EXP-006, BR-015) and rename only their own categories (CAT-003, BR-004).
- A member's own categories are offered only to them, but their names show to the whole family (CAT-002).
- ADR-0001 requires every read and write, including server actions, to go through one data-access layer.
- ADR-0002 uses Supabase PostgreSQL through its connection pooler, with Supabase Auth and auto-generated APIs off.

## Options
1. **Scoping in the app's data-access layer.**
   - How: one gateway built from the session; `familyId` and `userId` come from the session only; a lint rule blocks direct database access; cross-family tests for every endpoint.
   - Pros: simple; works with any pooler mode; easy to test and reason about.
   - Cons: a query in the data layer that leaves out the family filter is caught only by tests.
2. **Option 1 plus PostgreSQL row-level security.**
   - How: a restricted database role, the family ID set in each request's transaction, and a database policy on every table.
   - Pros: a forgotten filter still can't reach another family's rows.
   - Cons: every request needs a transaction (because of the pooler); sign-up, invite joining and sign-in need a privileged path; policies on every table to maintain; a missing setting silently returns no rows; more setup for a small app.
3. **A separate database or schema per family.**
   - Pros: the strongest separation.
   - Cons: migrations, connections and backups for every family. Far too heavy for this app.

## Decision
Option 1: **scoping in the app's data-access layer.**
- **One gateway:**
  - Server actions, route handlers and server components never use the database client directly.
  - They call `forSession(session)`, which returns data functions already tied to that user's `familyId` and `userId` (e.g. `expenses.list(filters)`, `expenses.update(id, data)`, `budget.set(amount)`).
  - Only the data-access layer may import the database client, and a lint rule (`no-restricted-imports`) enforces this.
- **Where the family comes from:** `familyId` and `userId` always come from the server-side session. They are never taken from the request, a URL, a form field or a cookie value set by the client.
- **Every family-owned table has a `family_id` column:** expenses, categories added by members, budget, alert records, invites and users.
  - Every read includes `family_id = familyId`.
  - Every insert sets `family_id` from the session.
- **Own-row rules:** updates and deletes of expenses and categories also include `user_id = userId` (EXP-005, EXP-006, CAT-003).
  - Offering categories when recording an expense lists only the defaults plus the member's own (CAT-002).
  - Showing category names on existing expenses uses any category in the family.
- **Responses:**
  - **Another family's item:** treated as not found (HTTP 404, or the same "not found" result from a server action). It looks exactly like an ID that doesn't exist.
  - **Another member's item in the same family:** refused as not allowed (HTTP 403). Members can already see those expenses in the family view, so their existence is not secret.
- **IDs:** all primary keys are random UUIDs, never counting numbers.
- **Flows before a family is known:** sign-up, sign-in and joining from an invite (AUTH-001, AUTH-002, FAM-001, FAM-003) use a separate, small set of functions in the data layer. They never return another family's data. The invite flow reads only the invite matching the token.
- **Tests (NFR-PR1):**
  - A cross-family test suite runs in CI on every change. For every server action and route, a user of family A uses family B's IDs and gets "not found", and family B's data is unchanged.
  - Own-row tests check that a member gets "not allowed" when they try to edit or delete another member's expense or category.
- **Later option:** PostgreSQL row-level security (option 2) can be added later as a second guard without changing table design, since every table already has `family_id`.

## Consequences
- Easier:
  - One clear place to check for every data rule.
  - Works with the Supabase pooler in any mode (ADR-0002).
  - Simple to test.
  - Spec scenarios for "other family" and "other member" map directly to tests.
- Harder:
  - Safety depends on the gateway, the lint rule, code review and the cross-family tests. A new endpoint without a cross-family test is a gap, so the PR checklist must ask for one.
  - The pre-family flows (sign-up, sign-in, invite) are the most sensitive code and need careful review.
- Later ADRs build on this one: authentication and sessions (the session supplies `userId` and `familyId`), invite tokens, account deletion (deleting by `user_id` and `family_id`), alerts and reports (all queries go through the gateway).

## Affects
- Requirements: NFR-PR1; BR-004, BR-010, BR-014, BR-015; FAM-001, FAM-003, FAM-004; EXP-003, EXP-004, EXP-005, EXP-006; CAT-002, CAT-003; BUD-002, BUD-003; ALR-001, ALR-002, ALR-003; RPT-001, RPT-002; AUTH-001, AUTH-002.
- Specs: none exist yet. When written, every spec needs "other family → not found" and, where it applies, "other member → not allowed" scenarios: specs/auth/spec.md, specs/family/spec.md, specs/expenses/spec.md, specs/categories/spec.md, specs/budget/spec.md, specs/alerts/spec.md, specs/reports/spec.md.
- Repo: .github/pull_request_template.md should ask for a cross-family test for each new endpoint. Make that change through /change.
