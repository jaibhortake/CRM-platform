# Accountable — product spec

## Part 1 — Requirements

### Records
- **R1 Organizations**: name (required, unique), industry, website (http/https only), phone, notes. List, search, add, edit, delete.
- **R2 Delete organization** keeps its contacts and deals; they show "No organization".
- **R3 Contacts**: first and last name (required), email, phone, title, organization (required on create), status Lead | Customer. List, search, add, edit, delete.
- **R4 Deals**: title (required), organization (required on create), main contact (optional, must belong to the org), value in whole dollars (>= 0), stage, expected close date, notes.
- **R5 Stages and probabilities**: Lead 5, Qualified 20, Proposal 40, Negotiation 70, Won 100, Lost 0 (%). Expected revenue = value x probability, rounded to whole dollars (half rounds up).
- **R6 Won rule**: moving a deal to Won sets its close date to today and makes its main contact a Customer. Moving it out of Won changes neither.
- **R7 Activities**: type Call | Email | Meeting | Note | Task, summary, date, done flag (for Task), linked to a contact and/or a deal. Stage changes are logged automatically as Note activities.

### Screens
- **R8 Dashboard**: open pipeline value, weighted forecast, won this month, deals by stage (funnel), revenue won over the last 6 months, next follow-ups (open tasks, soonest first), recent activity.
- **R9 Pipeline**: Kanban columns per stage with count and total; drag a card to change stage (with keyboard alternative via the card's stage menu); totals update immediately.
- **R10 Record pages**: organization, contact and deal pages with details and a timeline (newest first). A contact's timeline includes activity on their deals. An organization's timeline combines all its contacts and deals.
- **R11 Lists** for organizations, contacts and deals: search box, sortable columns, pagination (25 per page).
- **R12 Log activity** from any record page.

### Data and running
- **R13** `npm run dev` starts backend and frontend; first run seeds sample data (8 orgs, 20 contacts, 30 deals, 60 activities).
- **R14** `npm run seed` resets to sample data; `npm run empty` resets to an empty database.

### Quality
- **Q1** No errors in the browser console.
- **Q2** All controls reachable by keyboard, with a visible focus ring.
- **Q3** API returns clear 4xx errors for invalid input; the UI shows them next to the field.

## Part 2 — Design

### Architecture
- `backend/` FastAPI app, SQLite via the standard `sqlite3` module with a small migrations runner. Package layout: `accountable/core` (db, migrations, settings), `accountable/crm` (tables, schemas, routes, rules), `accountable/main.py`.
- `frontend/` React + TypeScript + Vite, React Router, @dnd-kit for drag and drop, Recharts for charts. Layout: `src/core` (api client, layout, ui kit), `src/crm` (pages and components).
- The Vite dev server proxies `/api` to the backend on port 8000.

### API (JSON, under `/api`)
- `GET/POST /organizations`, `GET/PATCH/DELETE /organizations/{id}`, `GET /organizations/{id}/timeline`
- Same shape for `/contacts` and `/deals`; `PATCH /deals/{id}` with `stage` applies R6 and logs the change.
- `GET/POST /activities`, `PATCH /activities/{id}` (mark done), `DELETE /activities/{id}`
- `GET /pipeline` (all deals for the board), `GET /dashboard`, `GET /health`
- List endpoints accept `q`, `sort`, `order`, `page`.

### Visual design
- Follows the brand skill. Left sidebar navigation (Dashboard, Pipeline, Deals, Contacts, Organizations), white cards on a slate canvas.
- Stage colours: Lead slate, Qualified sky, Proposal teal, Negotiation amber, Won green, Lost red.
- Chosen look: **mockup B** (`docs/mockups/mockup-B.html`) — dark sidebar, revenue chart as the dashboard hero, KPI row, funnel and follow-ups; pipeline columns with coloured stage headers.

### Testing
- Backend: pytest for rules R2, R5, R6, R7, R10 and the API.
- Frontend: Vitest for formatting and components.
- E2E: Playwright for list/search, add/edit/delete, drag to Won, timelines, the dashboard, and the console-error check.
- A human runs through the success criteria at the end.

## Decided / worth knowing
- No undo for a mistaken drag to Won in the MVP (the activity log records it).
- No pagination on pipeline columns; fine for one salesperson's deals.
- Chrome is the supported browser.
