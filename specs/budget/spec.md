# Monthly family budget
Source: prd.md BUD-001 (BUD-002 and BUD-003 not specified yet)
Related ADRs: ADR-0003 (money representation)

## BUD-001 Default monthly budget
When a family is created, the system SHALL set its monthly budget to ₹1,00,000 (BR-006).
The budget is stored in paise as `budget_paise` (ADR-0003), so ₹1,00,000 is `10000000`.

### Scenario: normal case
- WHEN a family is created (today only by sign-up without an invite, FAM-001)
- THEN its monthly budget is ₹1,00,000

### Scenario: budget must be whole rupees above ₹0
- WHEN anything tries to store a family budget that is ₹0 or less, or not a whole number of rupees
- THEN the database refuses it (ADR-0003 check: `budget_paise > 0 AND budget_paise % 100 = 0`)

### Scenario: other family → not found (ADR-0005)
- BUD-001 only sets the budget of the family being created; it reads and changes no other family's budget. Reading and changing a budget (BUD-002, BUD-003) will need this scenario with a test (added after review, approved by the user 2026-12-15)

## Change log
- CHG-001 2026-12-15: added BUD-001 default budget.
