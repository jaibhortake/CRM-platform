# Design: architecture, API, visuals, testing

## Architecture

- `backend/` FastAPI app, SQLite via the standard `sqlite3` module with a small migrations runner. Package layout: `accountable/core` (db, migrations, settings), `accountable/crm` (tables, schemas, routes, rules, health), `accountable/main.py`.
- `frontend/` React + TypeScript + Vite, React Router, @dnd-kit for drag and drop, Recharts for charts. Layout: `src/core` (api client, layout, ui kit), `src/crm` (pages and components).
- The Vite dev server proxies `/api` to the backend on port 8000.

## API (JSON, under `/api`)

- `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}`, `GET /organizations/{id}/timeline`
- Same shape for `/contacts` and `/deals`; `PATCH /deals/{id}` with `stage` applies R6 and logs the change.
- `GET/POST /activities`, `PATCH /activities/{id}` (mark done), `DELETE /activities/{id}`
- `GET /pipeline-health` (flagged open deals, ranked, and the calibration table; `/health` stays the liveness check), `GET /pipeline` (all deals for the board, each with its health flags), `GET /dashboard`, `GET /health`
- List endpoints accept `q`, `sort`, `order`, `page`.

## Visual design

- Follows the brand skill. Left sidebar navigation (Dashboard, Pipeline, Deals, Contacts, Organizations), white cards on a slate canvas.
- Stage colours: Lead slate, Qualified sky, Proposal teal, Negotiation amber, Won green, Lost red.
- Chosen look: **mockup B** (`docs/mockups/mockup-B.html`) — dark sidebar, revenue chart as the dashboard hero, KPI row, funnel and follow-ups; pipeline columns with coloured stage headers.

## Testing

- Backend: pytest for rules R2, R5, R6, R7, R10 and the API.
- Frontend: Vitest for formatting and components.
- E2E: Playwright for list/search, add/edit/delete, drag to Won, timelines, the dashboard, and the console-error check.
- A human runs through the success criteria at the end.

## Health page (pipeline-health change)

- Chosen look: **mockup C** (`docs/changes/pipeline-health/mockups/health-C.html`). The product owner chose it because the forecast question comes first: each stage shows a bar for the real win rate with an orange marker at the assumed probability, the closed-deal count, and the suggestion; then a "Needs attention, worst first" table with coloured flag chips (Overdue red, Quiet amber, Stuck blue).
- "Health" sits in the sidebar between Pipeline and Deals. Pipeline cards for flagged deals show the same chips.
