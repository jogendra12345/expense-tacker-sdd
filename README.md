# Expense Tracker

A personal expense tracker for a single user: record expenses, group them by category, set a monthly budget and see reports.

> **Status:** In development. Sign-up (AUTH-001, FAM-001, BUD-001) is built; see `specs/`.

## How this project works

The project is spec-driven: specs are written and approved before any code.

1. Requirements live in the product requirements document (PRD), each with an ID such as `EXP-007`.
2. Any behaviour change starts with the spec: update it, review it, and only then write code.
3. Nothing is built unless an approved spec covers it.
4. Every change is test-first: write a failing test named after its requirement ID, then make it pass.
5. Decisions and their reasons are recorded as architecture decision records (ADRs).

## Repository layout

| Path | Purpose |
| --- | --- |
| `docs/product/` | Product requirements (`prd.md`) |
| `specs/` | One folder per capability, describing what it does now |
| `docs/architecture/adr/` | Architecture decision records |
| `docs/changes/` | Change proposals and history |
| `docs/templates/` | Templates for specs, ADRs and changes |
| `.claude/` | Claude Code settings, skills and agents |
| `CLAUDE.md` | Working rules for Claude Code |

## Getting started

```bash
git clone https://github.com/jogendra12345/expense-tacker-sdd.git
cd expense-tacker-sdd
```

Needs Node.js 24 and Docker (for the test database).

```bash
npm install
npm run db:test:up   # start PostgreSQL for tests on localhost:54329 (once)
npm test             # all tests; wipes and rebuilds the test database (TEST_DATABASE_URL, never DATABASE_URL)
npm run dev          # run the app; set DATABASE_URL to a PostgreSQL database with the migrations applied
```

| Command | Purpose |
| --- | --- |
| `npm run db:generate` | Create a migration in `drizzle/` after changing `src/data/schema.ts` |
| `npm run db:test:down` | Remove the test database container |

The data model is described in `docs/architecture/data-model.md`.
