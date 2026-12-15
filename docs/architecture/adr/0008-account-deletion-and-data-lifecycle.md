# ADR-0008: Account deletion and data lifecycle: immediate cascade delete with a deletion log
Status: Accepted        Date: 2026-12-15
## Context
- **AUTH-004:**
  - Deleting an account deletes it and removes all of that member's expenses from the family.
  - When the last member of a family deletes their account, the family, its budget, its categories and its invite links are deleted too (BR-018).
- **NFR-PR4:**
  - Deleted data leaves the live database at once, and leaves backups once those expire (at most 30 days, NFR-B1).
  - Data is kept only while the account exists.
  - The check: after deletion the account cannot sign in, and none of its expenses appear in any view or report.
- **NFR-B2:** restoring a backup must work. A restore would bring back accounts deleted after that backup was made.
- **Earlier ADRs:**
  - Every family-owned table has `family_id`, and IDs are UUIDs (ADR-0005).
  - Sessions and failed sign-in rows belong to the user or email (ADR-0006).
  - Invites belong to the family and record `created_by` (ADR-0007).
  - Nightly dumps are kept 30 days (ADR-0002).
- **Edge cases:**
  - A member's own categories can be used only by that member (CAT-002), so only their own expenses reference them.
  - Two last members could delete their accounts at the same moment and leave a family with no members.
  - Anyone using a signed-in device could delete the account.

## Options
1. **Immediate delete in one transaction using foreign-key cascades, plus a small deletion log.**
   - Pros: meets "removed at once" exactly; the database guarantees nothing referencing the user is left; a lock prevents an empty family; the log lets a restore re-apply deletions.
   - Cons: cascades happen in the database, out of sight of app code; a table added later with the wrong `ON DELETE` setting is a gap, so a test must check it.
2. **Soft delete (`deleted_at` flag) and a later purge job.**
   - Pros: mistakes can be undone.
   - Cons: breaks "removed from the live database at once" (NFR-PR4); every query must filter deleted rows, which risks NFR-PR1; needs a scheduled job.
3. **Immediate delete with app code deleting each table in turn (no cascades).**
   - Pros: every delete is visible in the code.
   - Cons: easy to miss a table added later; the database does not catch it.

## Decision
Option 1: **immediate cascade delete with a deletion log.**
- **Confirm with password:**
  - Deleting an account requires the member to re-enter their password.
  - A wrong password refuses the deletion.
  - [ASSUMPTION] Wrong passwords here count toward the sign-in throttle (NFR-S3, ADR-0006).
  - This is new behaviour: AUTH-004 must be updated through /change before it is built.
- **One transaction:**
  1. Lock the member's family row (`SELECT … FOR UPDATE`), so two deletions in the same family run one after the other.
  2. Insert the user's ID and the time into `deleted_users`.
  3. Delete the user's `failed_signins` rows (matched by their normalised email).
  4. Delete the user row. Foreign keys with `ON DELETE CASCADE` remove that user's sessions, expenses, own categories and alert-shown records. Invites they created stay valid for the family: `created_by` uses `ON DELETE SET NULL`. [ASSUMPTION] FAM-002 does not say what happens to a deleted member's invites; the user chose to keep them on 2026-12-15.
  5. Count the family's remaining members. If none are left, delete the family row. `ON DELETE CASCADE` from the family removes its budget, invites, categories and anything else with that `family_id` (BR-018).
  6. Commit, then clear the session cookie.
- **Foreign-key rules:**
  - Every column referencing a user uses `ON DELETE CASCADE`, except `invites.created_by`, which uses `SET NULL`.
  - Every column referencing a family uses `ON DELETE CASCADE`.
  - An expense's reference to a category uses `ON DELETE RESTRICT`, so deleting a category that another member's expense still uses fails loudly instead of silently removing data.
- **Deletion log (`deleted_users`):**
  - Holds only the deleted user's UUID and the deletion time: no email, name or amounts.
  - Rows older than 30 days are deleted by the nightly backup job (ADR-0002) before it takes the dump.
  - The restore runbook (NFR-B2) ends with a step that deletes every user listed in `deleted_users`, using the same transaction. A restored backup therefore never brings back a deleted account.
- **Backups:** dumps that still contain the deleted data age out after 30 days through the bucket's lifecycle rule (ADR-0002). We do not edit old backups.
- **Tests:**
  - After deletion, the account cannot sign in, and none of its expenses appear in the family view, totals, filters or reports (NFR-PR4).
  - After deletion, no row in any table references the user's ID. The test checks every table in the schema, so a new table with the wrong foreign-key rule fails it.
  - Deleting the last member removes the family, its budget, categories and invites (BR-018).
  - Two last members deleting at the same moment leave no family behind.
  - A wrong password refuses the deletion.
  - Restoring a backup and running the runbook's final step removes users listed in the deletion log.

## Consequences
- Easier:
  - NFR-PR4 holds the moment the transaction commits.
  - The database enforces that nothing is left behind.
  - Restores are safe.
  - No soft-delete filters in queries.
- Harder:
  - Every new table must use the right `ON DELETE` rule; the all-tables test catches mistakes.
  - Deletion cannot be undone except by restoring a backup, which the deletion log then re-deletes.
  - Family totals and reports drop by the deleted member's expenses at once; alerts already shown that month stay shown (ALR-003).
  - The restore runbook gains one step.

## Affects
- Requirements: AUTH-004 (gains the password confirmation through /change); BR-018; FAM-002 (deleted member's invites stay valid); CAT-002; ALR-003; RPT-001, RPT-002, FAM-004 (deleted member's expenses disappear); NFR-PR4, NFR-B1, NFR-B2, NFR-S3.
- Specs: none exist yet. specs/auth/spec.md must cover password confirmation, the cascade, last-member family deletion and the deletion log. specs/family/spec.md must say a deleted member's invites stay valid. specs/categories/spec.md must say a deleted member's categories are deleted.
- PRD: docs/product/prd.md AUTH-004 needs the password confirmation added through /change.
