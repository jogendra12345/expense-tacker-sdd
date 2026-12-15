# ADR-0007: Invite link tokens: random token stored only as a hash
Status: Accepted        Date: 2026-12-15
## Context
- **FAM-002:** any member can get an invite link. A link is valid while it is less than 7 days old, defined by ADR-0004 as 168 hours from creation, and it can be used any number of times in that window (BR-012).
- **FAM-003:**
  - A visitor with a valid link signs up into that family, and no new family is created.
  - A link that is not valid is refused with a message.
  - A user who already belongs to a family is not moved and is told so.
- **NFR-PR2:** invite links cannot be guessed (at least 128 bits of randomness) and stop working after 7 days.
- **AUTH-004, BR-018:** when the last member deletes their account, the family's invite links are deleted too.
- Every user belongs to exactly one family (BR-014).
- Earlier ADRs: invites carry `family_id` and are read through the pre-family path (ADR-0005); times are `timestamptz` (ADR-0004); no personal data or secrets in logs (ADR-0002); session tokens are random and stored hashed (ADR-0006).

## Options
1. **Random token, stored only as a SHA-256 hash in an `invites` table.**
   - Pros: well over 128 bits of randomness; a leaked database or backup does not expose usable links; simple expiry, deletion and later revocation; same pattern as session tokens.
   - Cons: a link cannot be shown again after it is created; one more small table.
2. **Signed token with nothing stored (HMAC over family ID and creation time).**
   - Pros: no table.
   - Cons: links cannot be revoked one by one; a secret key to manage, and changing it breaks every link; strength comes from the key, not per-link randomness, which matches NFR-PR2 less well.
3. **Random token stored as plain text.**
   - Pros: the same link can be shown again.
   - Cons: anyone who reads the database or a backup gets working links into every family for up to 7 days.

## Decision
Option 1: **random token stored only as a hash.**
- **Creating a link (FAM-002):**
  - Each request from a member creates a new row in `invites`: `id` (UUID), `family_id`, `created_by` (user ID), `token_hash`, `created_at` (`timestamptz`).
  - The token is 32 bytes from a secure random source (256 bits), base64url-encoded.
  - Only the SHA-256 hash of the token is stored. The token itself is shown to the member once, inside the link, and never stored or logged.
- **Link format:** `https://<app>/join#<token>`.
  - The token is in the URL fragment, which browsers never send to the server, so it stays out of request logs (ADR-0002).
  - The join page reads the fragment in the browser and sends the token in the sign-up form's POST body.
  - The join page sets `Referrer-Policy: no-referrer`.
- **Checking a link (FAM-002, FAM-003, NFR-PR2):**
  - The server hashes the submitted token and looks up the row by hash.
  - The link is valid only if a row exists and `now - created_at < 168 hours` (ADR-0004).
  - A link that is missing, expired, or whose family no longer exists gets one message: the link is not valid.
  - Using a link does not use it up; it works any number of times until it expires (BR-012).
- **Joining (FAM-003):**
  - A visitor who signs up with a valid link is added to that link's family, and no new family is created (FAM-001 applies only without a link).
  - A signed-in user who opens any invite link is told they are already in a family and is not moved, because every user already has a family (BR-014).
- **Deletion (AUTH-004, BR-018):** invite rows are removed through a foreign-key cascade when their family is deleted. Expired rows may be deleted at any time; they are never valid again anyway.
- **Isolation (ADR-0005):** creating a link goes through the session gateway, so `family_id` comes from the session. Checking a link uses the pre-family path, which reads only the row matching the token hash and returns nothing about other families.
- **Tests:**
  - The token is 32 bytes from the secure random source (NFR-PR2).
  - A link at 167 h 59 m is accepted; a link at exactly 168 h is refused (fake clock, ADR-0004).
  - The same link works for two different visitors.
  - An unknown token is refused with the same message as an expired one.
  - A signed-in user opening another family's link is not moved.
  - Only the hash is stored.

## Consequences
- Easier:
  - Invite tokens and session tokens use the same simple pattern.
  - A leaked backup cannot be used to join a family.
  - Expiry is one comparison.
  - Revoking single links later would just mean deleting rows.
- Harder:
  - A member who loses a link must ask for a new one.
  - The join page needs a little browser script to read the fragment; it does not work with JavaScript turned off.
  - The `invites` table grows with every request; expired rows can be cleaned up later if it ever matters.

## Affects
- Requirements: FAM-001, FAM-002, FAM-003; BR-012, BR-014, BR-018; AUTH-001, AUTH-004; NFR-PR1, NFR-PR2.
- Specs: none exist yet. specs/family/spec.md, when written, must use the 168-hour rule, the `/join#<token>` link format, the "already in a family" rule for any signed-in user, and the same message for unknown and expired links. specs/auth/spec.md must cover sign-up with an invite token and the invite cleanup on family deletion.
