# Plan: MVP

## 1. What changes

- New: root `package.json` (scripts dev/seed/empty/test), `backend/` (uv project), `frontend/` (Vite React TS), `e2e/` (Playwright).
- Backend packages: `accountable/core` (db.py, migrations/, settings.py), `accountable/crm` (tables.py, schemas.py, rules.py, routes.py, seed.py), `accountable/main.py`.
- Frontend: `src/core` (api.ts, format.ts, Layout, ui), `src/crm` (Dashboard, Pipeline, lists, record pages, forms, Timeline).
- No changes to intent.md or spec.md.

## 2. Order of work

| Phase | Work                                                                                    | Spec items          |
| ----- | --------------------------------------------------------------------------------------- | ------------------- |
| P1    | Shell that runs: package scripts, FastAPI health, Vite app with sidebar layout          | R13                 |
| P2    | Schema + migrations, sample data, seed/empty commands                                   | R13, R14            |
| P3    | API: CRUD, validation, delete-org rule, stage rules, auto-logging, timelines, dashboard | R1–R7, R10, Q3      |
| P4    | Lists with search, sort, paging; add/edit/delete forms                                  | R1, R3, R4, R11, Q3 |
| P5    | Record pages, timelines, log-activity form                                              | R10, R12            |
| P6    | Pipeline board with drag and drop and a keyboard stage menu                             | R9, Q2              |
| P7    | Dashboard (mockup B)                                                                    | R8                  |
| P8    | E2E suite, console-error check, `npm test`                                              | Q1, Q2, all         |

## Traceability (spec → phase → proof)

| Spec | Phase | Proof                                                   |
| ---- | ----- | ------------------------------------------------------- |
| R1   | P3,P4 | pytest api_orgs; e2e crud                               |
| R2   | P3    | pytest test_delete_org_keeps_children                   |
| R3   | P3,P4 | pytest api_contacts; e2e crud                           |
| R4   | P3,P4 | pytest deal validation (org required, contact in org)   |
| R5   | P3    | pytest probabilities + half-up rounding                 |
| R6   | P3,P6 | pytest won rule; e2e drag to Won                        |
| R7   | P3,P5 | pytest stage change logged                              |
| R8   | P7    | pytest dashboard numbers; e2e dashboard                 |
| R9   | P6    | e2e drag updates totals; keyboard move                  |
| R10  | P3,P5 | pytest timelines (contact includes deals, org combines) |
| R11  | P4    | pytest search/sort/page; e2e search                     |
| R12  | P5    | e2e log activity                                        |
| R13  | P1,P2 | smoke test first run seeds                              |
| R14  | P2    | pytest seed/empty                                       |
| Q1   | P8    | e2e console listener on every page                      |
| Q2   | P6,P8 | e2e keyboard navigation                                 |
| Q3   | P3,P4 | pytest 422s; e2e field error                            |

## 3. Risks (most serious first)

1. Tests wiping real data → tests use a temporary DB file (`ACCOUNTABLE_DB`), never `data/accountable.db`.
2. Drag and drop flaky in E2E → also expose a keyboard stage menu and test both.
3. Money rounding differs between Python and JS → backend computes all money; frontend only formats.
4. Package structure too flat → `core` (plumbing) is kept separate from `crm` (domain) so future ERP modules sit beside `crm`. No per-record subpackages (over-engineering for an MVP).

## 4. Proof

- `npm test` runs pytest, Vitest and Playwright and must be green.
- Agent compares running screens with mockup B (screenshots in `docs/changes/mvp/screens/`).
- Human checks the success criteria in intent.md.
