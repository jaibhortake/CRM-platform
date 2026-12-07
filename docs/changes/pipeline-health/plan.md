# Plan: Pipeline Health & Forecast Calibration

## 1. Files that change

- New: `backend/accountable/core/migrations/002_stage_history.sql` (table + backfill), `backend/accountable/crm/health.py` (flags, ranking, calibration), `backend/tests/test_health.py`, `frontend/src/crm/Health.tsx`, `frontend/src/crm/HealthFlags.tsx`, `e2e/health.spec.ts`.
- Changed: `crm/routes.py` (record history on create and stage change; `GET /pipeline-health`; flags on `GET /pipeline`), `crm/seed.py` (realistic stage histories and dates), `App.tsx` and `core/Layout.tsx` (route + nav), `crm/Pipeline.tsx` (flag chips), `api.ts` (types), the fake API and component tests, `docs/STATUS.md`.

## 2. Order of work

| Phase | Work                                                                                                                             | Requirements  |
| ----- | -------------------------------------------------------------------------------------------------------------------------------- | ------------- |
| P1    | Migration 002: `stage_history(deal_id, stage, entered_at)`, backfilled from existing deals                                       | R15           |
| P2    | Record history on deal create and on every stage change                                                                          | R15           |
| P3    | `health.py`: flags (quiet, overdue, stuck), ranking, calibration, verdict; constants for 14 / 30 / 5                             | R16, R17, R18 |
| P4    | API: `GET /pipeline-health` (`/health` is already the liveness check); `GET /pipeline` deals carry `flags`                       | R16–R18       |
| P5    | Seed: each deal walks Lead → its stage with dated history; closed deals end Won/Lost, so calibration has data                    | R13, R18      |
| P6    | Frontend: Health page (mockup C: calibration bars with assumed marker, verdict, ranked table), nav link, chips on pipeline cards | R17, R18      |
| P7    | Tests: pytest, Vitest (fake API), Playwright; `npm run check` green                                                              | all           |

## Traceability

| Requirement            | Phase  | Proof                                                                                                                                                                    |
| ---------------------- | ------ | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------ |
| R15 history recorded   | P1, P2 | pytest: create + stage change write rows; migration backfills old deals                                                                                                  |
| R16 flags              | P3     | pytest: quiet at 14 days (13 is not), overdue, stuck at 30 days, closed deals never flagged, future tasks don't count as activity                                        |
| R17 ranking + badges   | P3, P6 | pytest: order by flag count then expected revenue; Vitest + E2E: chips on Health page and pipeline                                                                       |
| R18 calibration        | P3, P6 | pytest: win rate counts deals that passed through a stage; < 5 closed → not enough data; suggestion rounds to 5; probabilities unchanged; Vitest + E2E: bars and verdict |
| Success 5 (two clicks) | P6     | E2E: from the dashboard, one click on Health shows both answers                                                                                                          |

## 3. Risks

1. **Wrong "days" from timezones**: dates are stored and compared as ISO dates (no times), with `today` passed in, so tests are deterministic.
2. **Existing databases have no history**: the migration backfills one row per deal from `created_at`. Approximate, documented in spec.md.
3. **Misleading calibration with little data**: the minimum of 5 closed deals; counts always shown.
4. **Seed changes break existing E2E tests** that rely on names and stages: keep names and final stages; only add history and dates.
5. **Performance**: one query per table, computed in Python; fine for one salesperson's data.

## 4. Proof

- `npm run check` (lint, types, coverage, gitleaks, all tests) passes.
- New tests listed in the traceability table.
- Screenshot of the Health page compared with mockup C.
