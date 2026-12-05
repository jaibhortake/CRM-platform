# Requirements (R1–R14, Q1–Q3)

## Records

- **R1 Organizations**: name (required, unique), industry, website (http/https only), phone, notes. List, search, add, edit, delete.
- **R2 Delete organization** keeps its contacts and deals; they show "No organization".
- **R3 Contacts**: first and last name (required), email, phone, title, organization (required on create), status Lead | Customer. List, search, add, edit, delete.
- **R4 Deals**: title (required), organization (required on create), main contact (optional, must belong to the org), value in whole dollars (>= 0), stage, expected close date, notes.
- **R5 Stages and probabilities**: Lead 5, Qualified 20, Proposal 40, Negotiation 70, Won 100, Lost 0 (%). Expected revenue = value x probability, rounded to whole dollars (half rounds up).
- **R6 Won rule**: moving a deal to Won sets its close date to today and makes its main contact a Customer. Moving it out of Won changes neither.
- **R7 Activities**: type Call | Email | Meeting | Note | Task, summary, date, done flag (for Task), linked to a contact and/or a deal. Stage changes are logged automatically as Note activities.

## Screens

- **R8 Dashboard**: open pipeline value, weighted forecast, won this month, deals by stage (funnel), revenue won over the last 6 months, next follow-ups (open tasks, soonest first), recent activity.
- **R9 Pipeline**: Kanban columns per stage with count and total; drag a card to change stage (with keyboard alternative via the card's stage menu); totals update immediately.
- **R10 Record pages**: organization, contact and deal pages with details and a timeline (newest first). A contact's timeline includes activity on their deals. An organization's timeline combines all its contacts and deals.
- **R11 Lists** for organizations, contacts and deals: search box, sortable columns, pagination (25 per page).
- **R12 Log activity** from any record page.

## Data and running

- **R13** `npm run dev` starts backend and frontend; first run seeds sample data (8 orgs, 20 contacts, 30 deals, 60 activities).
- **R14** `npm run seed` resets to sample data; `npm run empty` resets to an empty database.

## Quality

- **Q1** No errors in the browser console.
- **Q2** All controls reachable by keyboard, with a visible focus ring.
- **Q3** API returns clear 4xx errors for invalid input; the UI shows them next to the field.
