# Accounts and sign-in
Source: prd.md AUTH-001 (AUTH-002 to AUTH-004 not specified yet)
Related ADRs: ADR-0001 (tech stack), ADR-0005 (family isolation), ADR-0006 (authentication and sessions), ADR-0011 (observability)

## AUTH-001 Sign up
A visitor SHALL be able to create their own account on the web with a name, an email and a password.

Field rules:
- **Name:** required. Leading and trailing spaces are removed before checking and storing. [ASSUMPTION] At most 100 characters.
- **Email:** required. Leading and trailing spaces are removed and the email is lower-cased before it is checked, stored and compared (ADR-0006). A valid format is [ASSUMPTION]: at most 254 characters, no spaces, exactly one `@`, at least one character before the `@`, and after the `@` a domain containing a dot with no empty parts (e.g. `a@b.co` is valid; `a@b`, `a@.co`, `a@b.` are not).
- **Password:** required. At least 8 characters; spaces count and are not removed. [ASSUMPTION] At most 128 characters, so very long inputs cannot slow the server.

Messages (shown next to the field they belong to):
- Name: "Enter your name." (or "Name must be at most 100 characters.")
- Email: "Enter a valid email address."
- Password: "Password must be at least 8 characters." (or "Password must be at most 128 characters.")
- Email already used: "An account with this email already exists."

### Scenario: normal case
- GIVEN no account uses the email `asha@example.com`
- WHEN a visitor submits the sign-up form with name `Asha`, email `asha@example.com` and password `correct horse`
- THEN an account is created with that name and email
- AND the password is stored only as an Argon2id hash, never as the password itself (NFR-S2)
- AND the visitor is signed in straight away and taken to the home page (decided 2026-12-15, resolving the ADR-0006 [ASSUMPTION])

### Scenario: session after sign-up
- WHEN a sign-up succeeds
- THEN a session is created as ADR-0006 describes: a token of 32 random bytes from a secure source, sent in a cookie with `HttpOnly; Secure; SameSite=Lax; Path=/`
- AND the cookie expires at the same moment as the session, so the person stays signed in after closing the browser until the session ends (added after review, approved by the user 2026-12-15)
- AND only the SHA-256 hash of the token is stored, with the user and an expiry 30 × 24 hours after creation (NFR-S3)
- AND a refused sign-up creates no session and sets no cookie

### Scenario: email is stored normalised
- WHEN a visitor signs up with email `  Asha@Example.COM `
- THEN the account's email is stored as `asha@example.com`

### Scenario: missing name
- WHEN a visitor submits the form with an empty name, or a name of only spaces
- THEN no account is created
- AND the form shows "Enter your name." next to the name field

### Scenario: email not in a valid format
- WHEN a visitor submits the form with email `asha@example` (or an empty email)
- THEN no account is created
- AND the form shows "Enter a valid email address." next to the email field

### Scenario: password too short
- WHEN a visitor submits the form with a 7-character password
- THEN no account is created
- AND the form shows "Password must be at least 8 characters." next to the password field
- AND a password of exactly 8 characters is accepted

### Scenario: several fields wrong
- WHEN a visitor submits the form with a missing name and a 5-character password
- THEN no account is created
- AND the form shows the message for each wrong field at the same time

### Scenario: email already used
- GIVEN an account uses `asha@example.com`
- WHEN a visitor signs up with `ASHA@example.com`
- THEN no new account is created and the existing account is unchanged
- AND the form shows "An account with this email already exists."
- AND this holds even when two sign-ups with the same email are submitted at the same moment (the database enforces unique emails)

### Scenario: form keeps what was typed
- WHEN a sign-up is refused for any reason
- THEN the form still shows the name and email that were typed
- AND the password field is empty; the password is never sent back to the browser

### Scenario: other family → not found (ADR-0005)
- Sign-up is a pre-family flow (ADR-0005): it takes no family or user ID from the request, and it never returns data about another account or family.
- WHEN a sign-up is refused because the email is already used
- THEN the answer contains only the messages and what the visitor typed; nothing about the existing account or its family (added after review, approved by the user 2026-12-15)

### Scenario: password is not logged
- WHEN a sign-up is submitted, whether it succeeds or not
- THEN the password and the email do not appear in any log output (NFR-S2, ADR-0011)
- AND this also holds when the database fails: the error raised carries no name, email or hash

## Change log
- CHG-001 2026-12-15: added AUTH-001 sign up.
