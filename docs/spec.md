# Accountable — product spec (index)

The living description of the product as it is today. Keep it current with every change; history lives in `docs/changes/`.

**Accountable** is a local, single-user sales CRM: organizations, contacts, deals, a drag-and-drop pipeline with stage probabilities, activity timelines, and a dashboard. It is the first module of a future business OS.

## Detailed specs (read the one your task needs)

- `docs/specs/requirements.md`: records, business rules, screens, data and quality requirements (IDs R1–R14, Q1–Q3)
- `docs/specs/design.md`: architecture, package layout, API, visual design, testing

## Decided / worth knowing

- No undo for a mistaken drag to Won in the MVP (the activity log records it).
- No pagination on pipeline columns; fine for one salesperson's deals.
- Chrome is the supported browser.
