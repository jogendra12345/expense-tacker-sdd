# Expense Tracker

A personal expense tracker for a single user: record expenses, group them by category, set a monthly budget and see reports.

> **Status:** Setup. No application code yet; requirements and specs come first.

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

Build, test and lint commands will be added once the app exists.
