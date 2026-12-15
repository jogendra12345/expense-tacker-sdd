# Data model
Source of truth: `src/data/schema.ts`; migrations in `drizzle/`. All IDs are random UUIDs (ADR-0005). Times are `timestamptz` in UTC (ADR-0004). Money is `bigint` paise (ADR-0003).

## families
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| budget_paise | bigint | default 10,000,000 (₹1,00,000, BUD-001); check `> 0` and whole rupees (ADR-0003) |
| created_at | timestamptz | |

## users
| Column | Type | Notes |
|---|---|---|
| id | uuid | primary key |
| family_id | uuid | → families.id, on delete cascade (BR-014: exactly one family) |
| name | text | trimmed, 1–100 characters (AUTH-001) |
| email | text | trimmed and lower-cased; unique (`users_email_unique`, AUTH-001, ADR-0006) |
| password_hash | text | Argon2id hash only (NFR-S2) |
| created_at | timestamptz | |

## sessions
| Column | Type | Notes |
|---|---|---|
| token_hash | text | primary key; SHA-256 hex of the cookie token, which is never stored (ADR-0006) |
| user_id | uuid | → users.id, on delete cascade |
| expires_at | timestamptz | 30 × 24 hours after creation (NFR-S3) |
| created_at | timestamptz | |

## Change log
- CHG-001 2026-12-15: added families, users, sessions.
