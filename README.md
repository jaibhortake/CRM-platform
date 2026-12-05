# CRM-platform — Accountable

A sales CRM (organizations, contacts, deals, drag-and-drop pipeline, activity timelines, dashboard), built with the AI-native SDLC and harness engineering practices from the _AI SDLC: The AI-Native Software Engineer_ course.

## Run it

Needs Node 22+, [uv](https://docs.astral.sh/uv/) and (for checks) [gitleaks](https://github.com/gitleaks/gitleaks).

```
npm install          # installs frontend + backend and the git hooks
npm run dev          # http://localhost:5173 (sample data on first start)
npm run seed | empty # reset to sample data / to empty
npm run check        # everything CI runs
```

## How it was built

- `docs/PRACTICES.md`: short notes on every course practice
- `docs/changes/mvp/`: intent → plan → review, one commit per SDLC stage
- `docs/spec.md`: the living spec; `docs/STATUS.md`: progress and improve runs
