# Review: pipeline-health vs main (policy: docs/REVIEW.md)

## Round 1

### Must fix

1. **Bug: sample closed deals had close dates unrelated to their history** (`backend/accountable/crm/seed.py`). A Won deal could show a close date months before the history says it reached Won, or before it was created, so the revenue chart and the history disagreed. Fix: a closed deal's close date is the day it entered its final stage; new test `test_sample_closed_deals_close_when_they_reach_their_final_stage`.

### Nits

1. Route function `get_health` didn't match its path `/pipeline-health`: renamed.
2. The verdict averages stage gaps without weighting by closed-deal count: acceptable for now; noted for a later change.

Security: endpoints are read-only and the SQL is parameterized; nothing found. Matches the docs: R15–R18 and success criteria 1–5 each have code and tests (see plan traceability).

## Round 2

No must-fix findings. `npm run check` green: 34 API, 22 frontend, 12 E2E tests.
