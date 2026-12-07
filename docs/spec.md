# Accountable — product spec (index)

The living description of the product as it is today. Keep it current with every change; history lives in `docs/changes/`.

**Accountable** is a local, single-user sales CRM: organizations, contacts, deals, a drag-and-drop pipeline with stage probabilities, activity timelines, a dashboard, and pipeline health with forecast calibration. It is the first module of a future business OS.

## Detailed specs (read the one your task needs)

- `docs/specs/requirements.md`: records, business rules, screens, data and quality requirements (IDs R1–R18, Q1–Q3)
- `docs/specs/design.md`: architecture, package layout, API, visual design, testing

## Decided / worth knowing

- No undo for a mistaken drag to Won in the MVP (the activity log records it).
- No pagination on pipeline columns; fine for one salesperson's deals.
- Chrome is the supported browser.
- Pipeline health (R15–R18): an existing database has no stage history, so the migration backfills one row per deal (its current stage, dated when the deal was created). Days in stage and calibration are therefore approximate for deals created before this change.
- Calibration counts a closed deal once per stage it passed through; with little data the "not enough data" rule (fewer than 5) protects against misleading percentages.
