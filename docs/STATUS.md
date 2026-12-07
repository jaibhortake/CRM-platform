# Status

- MVP: Plan stage done — `docs/changes/mvp/intent.md` agreed with the product owner.
- MVP: Design stage done — spec.md approved; mockup B chosen.
- MVP: Build stage — plan.md written.
- MVP: Deploy stage — REVIEW.md review: 2 must-fix (javascript: website links; failed pipeline move) and 3 nits, all fixed; round 2 clean. Awaiting human merge.
- MVP merged to main (human sign-off).
- Harness: docs split for progressive disclosure; STANDARDS.md; `npm run check` (Prettier, ESLint with complexity <= 10, tsc, Ruff, ty, pytest coverage >= 90%, Vitest coverage, gitleaks, Playwright); agent hooks (check on stop, block .env); lefthook pre-commit; GitHub Actions CI; gitleaks proven with a fake key; IMPROVE.md; reviewer and ui-check subagents.

## Improve runs

- 2026-12-05, mvp + harness: see "Seen once" below. Added E2E rules to AGENTS.md; added the chart-bars E2E assertion; IMPROVE step 4 now requires automation for repeats.

## Seen once (a second occurrence needs an automated check)

- Optimistic merge of old and new values hid the "from" stage in a log message (unit test caught it).
- SQLite connection used across FastAPI's threadpool; only E2E caught it, not TestClient unit tests.
- E2E read element positions before data loaded (flaky drag test).
- Drag-and-drop target chosen by card overlap instead of the pointer.
- Chart animation never finished, so bars were invisible (screenshot comparison caught it; now asserted in E2E).
- Sample data generated duplicate contact names.
- Hook scripts were not covered by the lint config's file pattern.
- Committed docs without running the pre-commit checks (hook not installed in that working copy). Rule: run `npm run check:quick` before any commit if `lefthook install` has not run.
- Harness merged to main (human sign-off). Next: push to GitHub and watch CI.
- 2026-12-07, ci fix: the first CI run failed in 10 seconds because `gitleaks/gitleaks-action` exits 1 on a repository's first push (a local scan of the same commits found no leaks). CI now installs the checksum-verified gitleaks CLI and scans every commit, as the course does, and uploads the Playwright report on failure. Verified with a fresh `npm ci` + `npm run check`.
- Seen once: a harness step (CI) was never run before merge because it can only run on GitHub. Rule if it comes back: push a branch and watch Actions before calling the harness done.
- 2026-12-07, harness gaps (audit against the course repo): added accessibility lint (jsx-a11y; fixed 5 findings: autoFocus replaced by dialog focus management, backdrop role); frontend unit coverage from 4% to 99% lines with 12 component tests on an in-memory fake API, enforced at >= 80%; pre-commit now formats and re-stages files (tested). Test counts: 24 API, 19 frontend, 10 E2E.
- Rule added to AGENTS.md (seen twice): never undo work with git while there are uncommitted changes.
- 2026-12-07, pipeline-health: Plan (interview: Quiet 14 days, Overdue, Stuck 30 days; Health page + pipeline badges; calibration suggests only; 5 closed deals minimum), Design (spec R15–R18, mockup C chosen), Build (stage history table + migration with backfill, `GET /pipeline-health`, flags on `GET /pipeline`, Health page), Test (screenshots vs mockup C), Deploy (review: 1 must-fix in sample data, fixed; round 2 clean). Awaiting human merge.
- Improve run (pipeline-health): new endpoint `/health` collided with the existing liveness check and was caught only by an old test. Seen once; fix if it comes back: check `docs/specs/design.md` API list for a name before adding a route. Also seen once: a browser download cut off by a command time limit looked like 12 failing tests; check the install output before reading test failures.

## Ideas for later

- Weight the calibration verdict by closed-deal count.
- Let the owner apply a suggested probability (with an audit entry), as a separate change.
