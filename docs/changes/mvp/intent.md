# Intent: Accountable-style CRM MVP

## Problem

A small business tracks customers and sales in spreadsheets, inboxes and people's heads. Nobody can see which companies we deal with, who our contacts are, or what happened last with a customer and what needs doing next.

## Outcome

A local, single-user sales CRM (the first step toward a business OS): Organizations, Contacts, Deals, a drag-and-drop Pipeline, Activities with timelines, and a Dashboard.

## Users

One salesperson, using it every day on their own computer. No login in the MVP.

## Decisions (from the Plan-stage interview)

- Deleting an Organization keeps its contacts and deals, shown as "No organization".
- Every new contact and deal must have an Organization (required field).
- Stage probabilities (pessimistic): Lead 5%, Qualified 20%, Proposal 40%, Negotiation 70%, Won 100%, Lost 0%.
- Moving a deal to Won sets its close date to today and makes its main contact a Customer.
- Organization pages show one combined timeline of their contacts' and deals' activity, newest first.
- Starts with sample data; `npm run empty` starts it empty.

## Constraints

- One command to start: `npm run dev` (Node and uv must already be installed).
- Same stack as the course: React + TypeScript (Vite) frontend, FastAPI + SQLite backend.
- No API keys needed.

## Success criteria

- `npm test` runs all unit and end-to-end tests and they pass.
- Someone new, using only the sample data, can find which companies we deal with, our contacts, what happened last with a customer and what needs doing next, each within a couple of clicks (this checks the problem statement).
- Dragging a deal between stages updates the column totals and the dashboard.
- Every screen looks sharp, modern and professional (human check).
- The agent uses the app end to end in a real browser before a human signs off.
