# Family and invites
Source: prd.md FAM-001 (FAM-002 to FAM-004 not specified yet)
Related ADRs: ADR-0005 (family isolation), ADR-0006 (authentication and sessions), ADR-0007 (invite link tokens)

## FAM-001 New family on sign-up without an invite
When a visitor creates an account without an invite link, the system SHALL create a new family and make that person its first member (BR-014).

### Scenario: normal case
- GIVEN a visitor with no invite link
- WHEN their sign-up (AUTH-001) succeeds
- THEN a new family is created
- AND the new account belongs to that family, and is its only member

### Scenario: two separate sign-ups
- WHEN two visitors each sign up without an invite link
- THEN each gets their own new family, and neither is a member of the other's family

### Scenario: refused sign-up creates no family
- WHEN a sign-up is refused for any AUTH-001 reason (wrong field or email already used)
- THEN no family is created
- AND the account and its family are created together or not at all

### Scenario: other family → not found (ADR-0005)
- Creating a family takes no family ID from the request: the new family's ID is made by the database, and sign-up never joins or reads an existing family (added after review, approved by the user 2026-12-15)

### Scenario: new family's budget
- WHEN a family is created by sign-up
- THEN its monthly budget is ₹1,00,000 (BUD-001, see specs/budget/spec.md)

## Change log
- CHG-001 2026-12-15: added FAM-001 new family on sign-up.
