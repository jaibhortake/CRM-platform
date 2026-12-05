# Review: mvp vs main (policy: docs/REVIEW.md)

## Round 1

### Must fix

1. **Security — script URL in website link** (`frontend/src/crm/RecordPages.tsx:129`, `backend/accountable/crm/schemas.py:21`). An organization website of `javascript:alert(1)` is saved and rendered as a clickable link, which runs script when clicked. Fix: accept only http(s) URLs in the API; render the link only for http(s).
2. **Bug — failed pipeline move leaves the card in the wrong column** (`frontend/src/crm/Pipeline.tsx:69`). If the PATCH fails (server down, validation), `moved` keeps the optimistic stage, no error shows, and an unhandled promise rejection is logged. Fix: revert and show the error.

### Nits

1. Delete from a list (`Lists.tsx:48`) and record pages ignore API errors (unhandled rejection). Show the message instead.
2. Ticking a task done in a timeline (`Timeline.tsx`) ignores API errors.
3. `GET /api/health` is not in spec.md; add it.

Passes 3 (docs) and 4 (standards): all spec items R1–R14, Q1–Q3 have code and tests (see plan traceability); SQL is parameterised and sort columns are whitelisted.

## Round 2

No must-fix findings. No new nits.
