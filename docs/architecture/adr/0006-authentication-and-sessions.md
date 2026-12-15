# ADR-0006: Authentication and sessions: our own email/password sign-in with database-backed sessions
Status: Accepted        Date: 2026-12-15
## Context
- **AUTH-001:** sign-up with a name, an email no one else uses, and a password of at least 8 characters. If the email is already used, the sign-up is refused and the message says so.
- **AUTH-002:** sign-in with email and password. A wrong email or password gets one message that does not reveal which detail was wrong or whether the account exists (NFR-S5).
- **AUTH-003:** sign-out ends the session. **AUTH-004:** deleting an account ends its sessions.
- **NFR-S2:** passwords are stored only as a slow salted hash (bcrypt or Argon2), never in plain text, logs or the repository.
- **NFR-S3:** after 5 failed tries in 15 minutes for one account or one IP address, further tries are throttled. Accounts are never locked. Sessions end after 30 days or on sign-out.
- **NFR-S1:** HTTPS only. **NFR-S4:** OWASP and dependency checks.
- Supabase Auth is off (ADR-0002). The session must supply `userId` and `familyId` to the data gateway (ADR-0005). Time windows use `timestamptz` and the clock module (ADR-0004). No personal data in logs (ADR-0002).
- Out of scope: password reset, social sign-in, email verification.

## Options
1. **Build it ourselves:** Argon2id hashing, a random session token in an HttpOnly cookie, a database `sessions` table, and our own throttle table.
   - Pros: meets every rule exactly as written (per-account and per-IP throttle, Argon2, real server-side sign-out); small; no auth dependency; fits ADR-0005 directly.
   - Cons: we own security-critical code, so it needs careful review and strong tests.
2. **Better Auth library** (email/password, Drizzle adapter, database sessions).
   - Pros: sign-up, sign-in and sessions come built in; actively maintained.
   - Cons: its default hash is scrypt, which NFR-S2 does not allow, so we must plug in Argon2; its rate limit is per IP only, so the per-account throttle is still ours; it owns its own tables, which we must fit around `family_id`; its error messages must be checked against NFR-S5; a fast-moving dependency in the most sensitive code.
3. **Auth.js (NextAuth v5) with the Credentials provider.**
   - Pros: well known in the Next.js world.
   - Cons: Credentials forces JWT sessions, which can't be ended server-side on sign-out or deletion without a deny-list (AUTH-003, AUTH-004); sign-up, hashing and throttling are still ours; the project's future is uncertain.

## Decision
Option 1: **our own email/password sign-in with database-backed sessions.**
- **Passwords (NFR-S2):**
  - Hashed with Argon2id (`@node-rs/argon2`, library default settings or stronger).
  - Only the hash is stored.
  - Passwords are never logged, never returned and never kept anywhere else.
  - Emails are trimmed and lower-cased before they are stored and compared, and they are unique in the database.
- **Sign-up (AUTH-001, FAM-001, FAM-003):**
  - Checks the name, email format and password length (at least 8 characters), and says which field is wrong.
  - If the email is already used, the sign-up is refused and the message says so. **Accepted:** this reveals at sign-up that an account exists, as AUTH-001 requires. NFR-S5 covers sign-in only.
  - On success, the user is signed in. [ASSUMPTION] The PRD does not say this; confirm in specs/auth/spec.md.
- **Sessions (AUTH-002, AUTH-003, NFR-S3):**
  - A session token is 32 random bytes from a secure random source.
  - It is sent in a cookie with `HttpOnly; Secure; SameSite=Lax; Path=/`.
  - The `sessions` table stores only the SHA-256 hash of the token, with `user_id` and `expires_at` (30 × 24 hours after creation, ADR-0004).
  - Each request looks up the session by hash, rejects it if it has expired, and loads `userId` and `familyId` from the user row for the data gateway (ADR-0005).
  - Sign-out deletes the session row and clears the cookie.
  - Deleting an account removes its sessions through a foreign-key cascade (AUTH-004).
  - Expired rows are deleted when they are next read. No background job is needed.
- **Sign-in errors (NFR-S5):**
  - A wrong password and an unknown email return exactly the same message.
  - For an unknown email, the code still runs one Argon2 verification against a fixed dummy hash, so the response time is about the same.
- **Throttling (NFR-S3):**
  - Every failed sign-in is recorded in a `failed_signins` table with the normalised email, the IP address and the time.
  - Before checking the password, the code counts failures in the last 15 minutes for that email and, separately, for that IP.
  - If either count is 5 or more, the try is accepted only if at least **60 seconds** have passed since the most recent failure for that email (or IP). Otherwise it is refused with "Too many tries. Please wait a minute." The password is not checked.
  - Accounts are never locked: a correct password always works once the wait has passed.
  - The IP address comes from the address Vercel's platform provides, never from a header the client controls.
  - Failure rows older than 15 minutes are ignored and can be deleted.
- **Cross-site request forgery:** Next.js server actions check the `Origin` header; the `SameSite=Lax` cookie adds a second guard. Any route handler that changes data accepts only `POST` and checks `Origin` too.
- **Tests:**
  - The stored hash is not the password, and logs never contain it (NFR-S2).
  - The 6th failed try within 15 minutes is throttled, for both per-account and per-IP; the account works again after the wait (NFR-S3).
  - The session expires after 30 days, and sign-out ends it (NFR-S3, AUTH-003).
  - A wrong password and an unknown account give the same message (NFR-S5).
  - All time-based tests use the fake clock (ADR-0004).

## Consequences
- Easier:
  - Every NFR-S2, S3 and S5 rule maps to a line of our own code and a test.
  - No auth dependency to keep up with.
  - Sign-out and account deletion truly end sessions.
  - The session gives the data gateway what it needs.
- Harder:
  - We own security-critical code; changes to it need extra review.
  - Each request costs one indexed session lookup.
  - The throttle depends on getting the real client IP from Vercel; this must be checked when deploying.
  - Adding password reset or social sign-in later would mean more of our own code, or moving to a library.
- Open follow-up, not decided here: sign-up can be used to check whether many emails have accounts. Throttling sign-up per IP would limit this, but it is not in the PRD or NFRs. It would need a PRD/NFR change first.

## Affects
- Requirements: AUTH-001, AUTH-002, AUTH-003, AUTH-004; FAM-001, FAM-003; NFR-S1, NFR-S2, NFR-S3, NFR-S4, NFR-S5, NFR-PR1 (session supplies the family scope).
- Specs: none exist yet. specs/auth/spec.md, when written, must include the 60-second wait after 5 failures in 15 minutes (per account and per IP), the same message for wrong password and unknown account, sign-out, and 30-day session expiry. specs/family/spec.md: whether a user who joins by invite is signed in straight away is [NEEDS CLARIFICATION].
