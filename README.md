# CRM-platform — Accountable

A sales CRM built end to end with an AI coding agent, following the **AI-native SDLC** and **harness engineering** practices from the course _AI SDLC: The AI-Native Software Engineer in the Agentic Era_.

The point of this repo is the product **and** how it was built: every stage left a document and a commit, so the whole process can be traced in `git log` and `docs/`.

---

## 1. What the product does

Accountable is a single-user sales CRM (the first module of a future "business OS"):

- **Organizations, contacts, deals**: lists with search, sorting and paging; add, edit, delete.
- **Pipeline board**: drag deals between stages (Lead → Qualified → Proposal → Negotiation → Won / Lost). Column totals update instantly. There is also a stage menu on each card for keyboard users.
- **Business rules**: each stage has a win probability (5 / 20 / 40 / 70 / 100 / 0 %); expected revenue = value × probability. Moving a deal to **Won** sets its close date to today and turns its main contact into a **Customer**. Every stage change is logged.
- **Timelines**: every record shows its activity, newest first. A contact includes activity on their deals; an organization combines all its contacts and deals.
- **Dashboard**: revenue won over 6 months, open pipeline, weighted forecast, won this month, sales funnel, next follow-ups and recent activity.

**Stack**: React + TypeScript (Vite) frontend, FastAPI + SQLite backend (Python, managed by uv), Playwright for end-to-end tests.

---

## 2. The core idea of the approach

Coding agents now write most of the code, so the bottleneck has moved from **building** to **deciding what to build, reviewing and testing**. The human's job is four things the agent cannot own:

| Human responsibility | What it meant in this project                                                                                              |
| -------------------- | -------------------------------------------------------------------------------------------------------------------------- |
| **Intent**           | Saying clearly what to build and why (`intent.md`), with success criteria                                                  |
| **Judgment**         | Answering the agent's questions, challenging its plan, deciding how deeply to review                                       |
| **Taste**            | Overriding defaults (pessimistic probabilities, required organization) and choosing the look (mockup B)                    |
| **Accountability**   | A human approved every merge to `main` and does the push. The agent may work up to the production gate but never passes it |

---

## 3. The six stages we followed (Anthropic's AI-native SDLC)

One branch per change (`mvp`), one commit per stage, then a human-approved merge to `main`. Each stage produces a document that is the agent's memory for the next stage.

| #   | Stage    | Hat                        | Artifact                                       | Commit                                           |
| --- | -------- | -------------------------- | ---------------------------------------------- | ------------------------------------------------ |
| 1   | Plan     | Product owner              | `docs/changes/mvp/intent.md`                   | `Plan: intent.md agreed`                         |
| 2   | Design   | Product owner              | `docs/spec.md`, `docs/mockups/`                | `Design: spec.md`, `Design: chosen mockup (B)`   |
| 3   | Build    | Engineer                   | `docs/changes/mvp/plan.md`, the code           | `Build: plan.md`, `Build: the MVP`               |
| 4   | Test     | Engineer + QA              | test suite, `docs/changes/mvp/screens/`        | `Test: one command, mockup comparison and fixes` |
| 5   | Deploy   | Reviewer + release manager | `docs/REVIEW.md`, `docs/changes/mvp/review.md` | `Deploy: review fixes` → merge                   |
| 6   | Maintain | Product owner              | `docs/STATUS.md`, `docs/IMPROVE.md`            | improvement runs                                 |

### Stage 1 — Plan: an interview, not a ticket

Instead of writing user stories, the **agent interviewed the product owner** about scope, users, edge cases and success. Decisions that came out of it:

- Deleting an organization **keeps** its contacts and deals, shown as "No organization".
- Every contact and deal **must** have an organization. This overrode the agent's suggestion and is an example of judgment.
- **Pessimistic** win probabilities (5/20/40/70%) instead of the usual 10/25/50/75%. This is an example of taste.
- Won → set close date + contact becomes Customer; organizations get a combined timeline; start with sample data, with a command to start empty.
- Success criteria include one that checks the **original problem** is solved, not just that features exist: "someone new can find what happened last with a customer within a couple of clicks".

### Stage 2 — Design: spec + three mockups

- The agent wrote `spec.md` with numbered requirements (R1–R14, quality Q1–Q3) and design (architecture, API, visuals, tests), plus a **"Decided / worth knowing"** section (no undo for a mistaken drag to Won, no paging in pipeline columns, Chrome only). The human reads those sections closely and skims the rest; how deep to read is itself a judgment call based on risk.
- A **brand skill** (`.claude/skills/brand/`) told the agent the colours, type and tone.
- The agent produced **three different HTML mockups** (A, B, C) with screenshots; the product owner chose **B** (dark sidebar, revenue chart as the hero, coloured pipeline headers).

### Stage 3 — Build: plan first, challenge it, then code

- `plan.md` has four parts: **what changes, order of work (8 phases), risks, proof**.
- Following the course's lesson, the plan includes a **traceability table**: every spec item → the phase that builds it → the test that proves it. In the course, asking for this table uncovered missing tests and wrong ordering.
- The **package structure was challenged up front**: plumbing (`accountable/core`) kept separate from domain code (`accountable/crm`) so future modules like ERP can sit beside `crm`, without over-engineering.
- Risks were designed out, not just listed. For example, tests always use a throwaway database so they can never wipe real data.
- Then: "implement plan.md in order, write the tests, run them as you go, leave the commits to me."

### Stage 4 — Test: one command, plus a visual check

- `npm test` runs everything: **pytest** (API and rules), **Vitest** (frontend units) and **Playwright** (real browser: CRUD, search, drag to Won, timelines, keyboard use, no console errors).
- The agent took **screenshots of the running app and compared them with mockup B**. This found three real problems: the revenue chart bars never drew, "recent activity" showed future tasks, and the Lost column was cut off on a laptop screen. All were fixed, and a test was added so the chart bug can't return.
- The human then checks the app against the intent's success criteria.

### Stage 5 — Deploy: review against a policy, human merges

- `docs/REVIEW.md` is **our** review policy, with separate passes for bugs, security, "matches the spec" and standards. Must-fix findings block the merge; at most 5 nits are reported.
- Round 1 found **2 must-fix** issues:
  - **Security**: a website field accepted `javascript:` links, which would run script when clicked.
  - **Bug**: a failed pipeline move left the card in the wrong column with no message.

  It also found 3 nits. All were fixed with new tests. Round 2 was clean (see `docs/changes/mvp/review.md`).

- The **human approved the merge** to `main`.

### Stage 6 — Maintain

`docs/STATUS.md` tracks what's done. Findings from use and from the improve step (below) feed the next intent.

---

## 4. Harness engineering: making the agent reliable

**Agent = model + harness.** Harness engineering means improving everything around the model so it can take on bigger tasks safely. Done on its own `harness` branch, covering the course's six practices:

1. **Shared setup in the repo**: `AGENTS.md`, `.claude/settings.json`, the brand skill and subagents are versioned, so every teammate's agent behaves the same.
2. **Repo as memory**:
   - `AGENTS.md` is short and only _points_ to other docs (**progressive disclosure**: the agent reads what it needs).
   - `docs/spec.md` is a living index of the product as it is today, with details in `docs/specs/`.
   - Each change keeps its own `docs/changes/<change>/intent.md` and `plan.md` as history.
3. **Standards, enforced by tools**:
   - `docs/STANDARDS.md` holds our taste: delete dead code, no premature abstractions, comment the why.
   - `npm run check` enforces the rest:
     - Prettier, ESLint (complexity ≤ 10) and tsc for the frontend.
     - Ruff and ty for the backend.
     - Test coverage ≥ 90% for the backend.
     - Gitleaks.
     - The full Playwright suite.
   - Agents don't mind strict rules: the complexity check made the agent refactor three form components.
4. **Feedback loops at every step**:

   | Where                         | What runs                                                                               | Can it be skipped?                  |
   | ----------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------- |
   | Agent **Stop hook**           | `npm run check:quick` before the agent may finish a turn; failures go back to the agent | Blocks once (avoids infinite loops) |
   | Agent **PreToolUse hook**     | blocks any edit of `.env` files                                                         | No                                  |
   | Git **pre-commit** (lefthook) | format, lint, types, gitleaks on staged files                                           | `--no-verify` can skip it           |
   | **GitHub Actions CI**         | everything, on every push                                                               | No: the final safety net            |

5. **Security**: we planted a fake API key on a throwaway branch and **gitleaks blocked the commit**. CI scans every commit too, so skipping the local hook doesn't help. Permissions also deny the agent read access to `.env`.
6. **Harness discipline and self-improvement**:
   - `docs/IMPROVE.md` runs at the end of each change. It's a post-mortem whose rule is "fix the harness, not just the bug".
   - A mistake seen twice must get an automated check.
   - Its last step is **recursive self-improvement**: improve the improvement recipe itself.
   - The first run logged 8 mistakes in `docs/STATUS.md` and added new rules to `AGENTS.md`. Examples: a SQLite threading bug that only browser tests caught, and a test that read positions before data loaded.

**Subagents** (Week 1 Day 5) are in `.claude/agents/`. Each is a fresh, focused context with its own tools and model:

- **`reviewer`** reviews a branch against `REVIEW.md` and only reports.
- **`ui-check`** compares screenshots with the chosen mockup.

---

## 5. Git history = the process

```
main  ── first commit ──┬─────────────────────────── merge mvp ──┬──────────────── merge harness ── README
                        └ mvp: Plan → Design ×2 → Build ×2 → Test → Deploy        └ harness: spec split → standards+check → hooks+CI → IMPROVE+subagents
```

Run `git log --oneline --graph` to walk through it stage by stage.

---

## 6. Run it

Needs Node 22+, [uv](https://docs.astral.sh/uv/) and [gitleaks](https://github.com/gitleaks/gitleaks) (`winget install --id Gitleaks.Gitleaks` on Windows).

```
npm install          # installs frontend + backend and the git hooks
npm run dev          # http://localhost:5173 (sample data on first start)
npm run seed         # reset to sample data
npm run empty        # start with an empty database
npm run check        # everything CI runs
npm run format       # auto-fix formatting
```

## 7. Where to look

| File                                                     | What it is                                                                                                                             |
| -------------------------------------------------------- | -------------------------------------------------------------------------------------------------------------------------------------- |
| `docs/PRACTICES.md`                                      | Short notes on every practice from both weeks of the course, including teams, worktrees, AWS AI-DLC, security and the software factory |
| `docs/changes/mvp/`                                      | intent → plan → review → screenshots for the MVP                                                                                       |
| `docs/spec.md`, `docs/specs/`                            | The living spec                                                                                                                        |
| `docs/REVIEW.md`, `docs/STANDARDS.md`, `docs/IMPROVE.md` | Review policy, coding standards, self-improvement recipe                                                                               |
| `docs/STATUS.md`                                         | Progress, improve runs, mistakes seen once                                                                                             |
| `AGENTS.md`, `.claude/`                                  | The agent's instructions, hooks, skill and subagents                                                                                   |

## 8. Explaining it in one minute

> We treated the coding agent as a fast but fallible engineer and put a process and a harness around it. Humans own the intent, the judgment calls, the taste and the sign-off. Each of the six SDLC stages produced a document and a commit, so the repo itself is the agent's memory. Quality isn't left to review alone: standards are baked into hooks and CI, so the agent can't finish, commit or merge code that fails them. Every mistake is turned into a better harness.
