# ADR-0002: Hosting, region and backups: Vercel (Mumbai) + Supabase PostgreSQL (Mumbai) + nightly backup to S3 (Hyderabad)
Status: Accepted        Date: 2026-12-15
## Context
ADR-0001 chose one Next.js app on PostgreSQL. We now need to decide where it runs, in which region, and how backups work. The NFRs set these targets:
- HTTPS only, TLS 1.2+, HSTS (NFR-S1).
- 99.5% monthly uptime (NFR-A1).
- Daily backups, kept 30 days, in a separate storage account in a different region; at most 24 h of data loss (NFR-B1).
- Restore in under 4 h, with a drill every quarter (NFR-B2).
- Data and backups encrypted at rest (NFR-PR3).
- Deleted data removed from backups within 30 days (NFR-PR4, AUTH-004, BR-018).
- Speed targets (NFR-P1, NFR-P2, NFR-P3) for users in India (INR, IST, BR-001, BR-017).

## Options
1. **AWS only, Mumbai (ap-south-1):** Amplify Hosting for Next.js, RDS PostgreSQL with KMS encryption, AWS Backup copies to a separate account in Hyderabad (ap-south-2).
   - Pros: every NFR is met by built-in AWS features; all data stays in India; one vendor with uptime guarantees in its contracts.
   - Cons: the most setup (IAM, VPC, two accounts, KMS); encryption must be chosen when the database is created; higher cost (about US$40–70/month).
2. **Vercel (functions in Mumbai, `bom1`) + Supabase PostgreSQL (Mumbai) + our own nightly `pg_dump` to S3 in Hyderabad.**
   - Pros: simplest Next.js deployment with HTTPS and HSTS by default; app and database in the same region; Supabase encrypts at rest; our own dump job meets B1 and PR4 exactly and gives a portable restore; low cost (about US$45/month).
   - Cons: two vendors plus a backup job we run and watch; no contractual uptime guarantee on paid tiers; Vercel logs may be stored outside India; serverless functions need Supabase's connection pooler.
3. **One VPS in Bangalore (Docker, Next.js and our own PostgreSQL).**
   - Pros: cheapest (about US$15–30/month); full control; data stays in India.
   - Cons: we own patching, disk encryption, TLS renewal and backups; one machine is a single point of failure for NFR-A1; the most ongoing work and the most ways to fail security checks (NFR-S4).
(Costs are rough estimates from 2026-12-15 and must be checked against current pricing.)

## Decision
Option 2.
- **App:** Vercel, paid (Pro) plan, with server functions pinned to Mumbai (`bom1`). Use a custom domain with HTTPS only, HTTP redirected to HTTPS, and HSTS on (NFR-S1).
- **Database:** Supabase PostgreSQL, paid (Pro) plan, in Mumbai (ap-south-1), with encryption at rest (NFR-PR3). The app connects through Supabase's connection pooler. We use only Supabase's PostgreSQL. Its Auth, Storage and auto-generated APIs stay off, because sign-in is decided in the auth ADR and data access goes through our own layer (ADR-0001).
- **Backups (NFR-B1, NFR-PR4):** a scheduled GitHub Actions job runs `pg_dump` every night. It uploads the dump to an S3 bucket in a **separate AWS account** in Hyderabad (ap-south-2), with server-side encryption on, bucket versioning off, and a lifecycle rule that deletes objects after 30 days. The job's credentials can only write to that bucket. If the job fails, it sends an alert to the maintainers. Supabase's own daily backups stay on as a second copy.
- **Restore (NFR-B2):** a written runbook restores the latest dump into a fresh PostgreSQL database. We run it as a drill every quarter, aiming for under 4 h, and record the result.
- **Why:** this is the simplest, cheapest setup that fits Next.js (ADR-0001) and meets every backup and encryption NFR. The backup is a plain dump, so we don't depend on any vendor's backup format.
- [NEEDS CLARIFICATION] Must all data, including logs, stay in India? Primary data and backups stay in India. Vercel's logs and build data may not, so until this is answered, the app must not write personal data (emails, names, amounts, notes) to logs.

## Consequences
- Easier:
  - Deploys happen on every push, with preview deploys.
  - TLS is managed for us.
  - App and database are in the same region, which helps NFR-P1 and NFR-P3.
  - Restoring from a plain `pg_dump` works on any PostgreSQL host, so moving to another host later is possible.
- Harder:
  - We have two vendors plus AWS, so three sets of accounts and bills.
  - We own the backup job, its alerts and the restore drills.
  - NFR-A1 has no contractual guarantee from Vercel or Supabase, so we rely on the uptime monitor (observability ADR) and on their track record.
  - Serverless functions need the pooled connection string, and we must check Drizzle works with it.
  - Vercel's static asset cache must never hold family data; this matches the no-cache rule in ADR-0001.
  - The "no personal data in logs" rule must be followed in code and checked in review.
- Later ADRs build on this one: observability (uptime monitor and RUM on Vercel), and testing/CI (preview deploys as the target for Lighthouse, ZAP and Playwright).

## Affects
- Requirements: AUTH-004, BR-018 (deleted data ages out of backups); NFR-S1, NFR-A1, NFR-B1, NFR-B2, NFR-PR3, NFR-PR4, NFR-P1, NFR-P2, NFR-P3.
- Specs: none exist yet. specs/auth/spec.md (account deletion and backup retention) must reflect the 30-day backup age-out when it is written.
