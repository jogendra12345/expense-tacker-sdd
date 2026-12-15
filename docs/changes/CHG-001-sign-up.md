# CHG-001: Sign up and new family          Status: Done
## Request
Implement AUTH-001 (sign up) and FAM-001 (a new family is created on sign-up without an invite) from docs/product/prd.md, using specs/auth/spec.md and specs/family/spec.md.

## Spec changes
- Added: AUTH-001 in specs/auth/spec.md (new file), including sign-in straight after sign-up (session per ADR-0006).
- Added: FAM-001 in specs/family/spec.md (new file).
- Added: BUD-001 in specs/budget/spec.md (new file): a new family gets the ₹1,00,000 budget.
- PRD: no change. ADR-0006: the "signed in after sign-up" [ASSUMPTION] marked as confirmed.
- Decisions 2026-12-15 (user): sign in after sign-up = yes; set BUD-001 budget now = yes; keep the [ASSUMPTION] limits (name ≤ 100, email ≤ 254 and format rule, password ≤ 128).
- Added after review, approved by the user 2026-12-15: cookie expires with the session (AUTH-001); "other family → not found" notes for the pre-family flow (auth, family, budget specs, ADR-0005); no personal data in database errors (AUTH-001).

## Tasks
- [x] Test database: PostgreSQL 17 container (`npm run db:test:up`), migrations applied by Vitest global setup; tests use TEST_DATABASE_URL only, never DATABASE_URL — whole suite passes with a wrong DATABASE_URL set
- [x] Schema + migration `drizzle/0000_sign_up.sql`: families (budget default + check), users (unique email), sessions (token hash) — BUD-001 tests pass
- [x] Field rules `src/auth/validate-sign-up.ts` — 24 AUTH-001 unit tests pass
- [x] Sign-up flow `src/auth/sign-up.ts`, `src/data/pre-family.ts`: Argon2id hash, family + user + session in one transaction, duplicate email incl. concurrent, no personal data in errors — 18 AUTH-001/FAM-001/BUD-001 integration tests pass
- [x] Server action `src/app/sign-up/actions.ts`: session cookie + redirect to home — 3 AUTH-001 tests pass
- [x] Form `src/app/sign-up/page.tsx`, `sign-up-form.tsx`: messages next to fields, keeps name/email, empties password — 3 AUTH-001 tests pass
- [x] CI test job gets a PostgreSQL service container (ADR-0012)
- [x] Visual design (user request 2026-12-15, no behaviour change): `src/app/globals.css`, fonts in `layout.tsx` (Baloo 2, Hind via next/font), styled home and sign-up pages; labels, messages, ids and aria attributes unchanged — all tests still pass, checked by screenshots at 1366 px and 360 px
- [x] Docs: README, CLAUDE.md commands, docs/architecture/data-model.md
- [x] Reviewer agent run; fixed: database errors leaked parameters, tests could wipe DATABASE_URL, email length counted in UTF-16 units

## Proof
- `npm test` → Test Files 5 passed (5), Tests 48 passed (48)
- `npx tsc --noEmit` → no errors; `npx next build` → compiled, `/sign-up` route built
- Pull request: https://github.com/jogendra12345/expense-tacker-sdd/pull/5
- Follow-ups (not in this change): ADR-0012 CI gates (type check, gitleaks, npm audit); ADR-0005 lint rule; /security-review
