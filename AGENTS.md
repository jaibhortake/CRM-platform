# Accountable CRM — agent guide

A sales CRM (MVP) that will grow into a business OS. Built with the AI-native SDLC.

## Where to find things (read only what the task needs)

- What the product is today: `docs/spec.md`
- The change in progress: `docs/changes/<change>/intent.md` and `plan.md`
- Tech stack and commands: `docs/TECH_STACK.md`
- Coding standards: `docs/STANDARDS.md`
- Review policy: `docs/REVIEW.md`; self-improvement: `docs/IMPROVE.md`
- Progress: `docs/STATUS.md` — update it when you finish a piece of work
- The look: the `brand` skill
- How we work (course practices): `docs/PRACTICES.md`

## Rules

- Work on a branch per change; commit after each SDLC stage. A human merges to main.
- Change only the files the task names.
- Run `npm run check:quick` before you finish a turn.
- Keep secrets in `.env` only; never commit them.
- Run the E2E suite (`npm run test:e2e`) for any backend or UI change; API unit tests alone miss threading and browser issues.
- In E2E tests, wait for the data to render before reading positions or totals.
- After a UI change, use the `ui-check` subagent; before a merge, use the `reviewer` subagent.
- At the end of each change, follow `docs/IMPROVE.md`.
- Never undo work with git (`reset --hard`, `checkout --`, `restore`) while there are uncommitted changes; revert your own edits instead. (Seen twice: in the course's dark-mode change and in our gaps fix.)
