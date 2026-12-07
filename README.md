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

- **Pipeline health & forecast calibration (our own feature, not in the course)**: a Health page ranks open deals that need attention (Quiet 14+ days, Overdue, Stuck 30+ days in a stage) with chips on the pipeline board, and compares our assumed stage probabilities with the real win rate of closed deals that passed through each stage, suggesting new values without ever changing them automatically. Built through all six stages: see `docs/changes/pipeline-health/`.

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
     - Prettier, ESLint (TypeScript, React Hooks and accessibility rules, complexity ≤ 10) and tsc for the frontend.
     - Ruff and ty for the backend.
     - Test coverage ≥ 90% for the backend and ≥ 80% for the frontend (component tests against an in-memory fake API).
     - Gitleaks.
     - The full Playwright suite.
   - Agents don't mind strict rules: the complexity check made the agent refactor three form components.
4. **Feedback loops at every step**:

   | Where                         | What runs                                                                               | Can it be skipped?                  |
   | ----------------------------- | --------------------------------------------------------------------------------------- | ----------------------------------- |
   | Agent **Stop hook**           | `npm run check:quick` before the agent may finish a turn; failures go back to the agent | Blocks once (avoids infinite loops) |
   | Agent **PreToolUse hook**     | blocks any edit of `.env` files                                                         | No                                  |
   | Git **pre-commit** (lefthook) | formats + re-stages files, then lint, types, gitleaks                                   | `--no-verify` can skip it           |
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

## 9. Playbook: use this approach on your own project

Follow these steps with Claude Code (or Codex, Copilot, Cursor: same prompts). Lines in `code` blocks starting with `git`/`npm` are terminal commands; the quoted blocks are what you tell the agent. Commit after every stage.

### Step 0: Set up once

1. Install: Git, Node 22+, Python with [uv](https://docs.astral.sh/uv/), [gitleaks](https://github.com/gitleaks/gitleaks) (`winget install -e --id Gitleaks.Gitleaks` or `brew install gitleaks`), VS Code and your coding agent (`npm install -g @anthropic-ai/claude-code`).
2. Create the repo and the agent's memory:

   ```
   mkdir my-app && cd my-app && git init -b main
   mkdir -p docs/changes .claude/skills/brand
   ```

3. Tell the agent:

   > Create a short AGENTS.md that only points to other docs (progressive disclosure): docs/spec.md for what the product is, docs/changes/<branch>/ for the current change's intent.md and plan.md, docs/TECH_STACK.md, docs/STATUS.md (update it when you finish work), and the brand skill for UI work. Then write docs/TECH_STACK.md with: <your stack>, one-command scripts `npm run dev`, `npm test`, `npm run seed`, and the test tools <your unit and E2E tools>.

4. Optional but taught in the course: `claude mcp add -s project playwright -- npx @playwright/mcp@latest` (lets the agent drive a browser), and a brand skill in `.claude/skills/brand/SKILL.md` (colours, type, tone).
5. Keep your personal `~/.claude/CLAUDE.md` tiny so every teammate's agent behaves the same.

### Step 1: Plan (product owner hat: intent)

```
git checkout -b <change-name>
```

Write 5–10 rough lines about the problem into `docs/changes/<change-name>/intent.md` (problem, outcome, users, constraints). Then:

> Read docs/changes/<change-name>/intent.md and interview me about anything unclear or missing: scope, users, constraints and what success looks like. Then update intent.md with my answers and add success criteria, including one that checks the original problem is solved.

Answer every question; override its recommendation where you disagree. Read the diff yourself.

```
git add . && git commit -m "Plan: intent.md agreed"
```

### Step 2: Design (product owner hat: taste)

> Read the intent and write docs/spec.md with the requirements (numbered) and the design. Use the brand skill. List any concerns and decisions at the top.

Answer the concerns, then `git commit -am "Design: spec.md"`.

> Make three different mockups of the main screens as HTML files in docs/mockups/, following spec.md and the brand skill. Take a screenshot of each with Playwright and save it beside the HTML.

Pick one (or combine), then:

> Record my choice of mockup <X> and my reasons in docs/spec.md.

```
git add . && git commit -m "Design: chosen mockup"
```

### Step 3: Build (engineer hat: judgment)

> Read the intent and docs/spec.md and write docs/changes/<change-name>/plan.md with four sections: Files that change, Order of work (in phases), Risks, and Proof (the unit and end-to-end tests). Include a table mapping every spec requirement to the phase that builds it and the test that proves it. Don't write any code yet.

Challenge it before any code exists, for example:

> What could this break? Which step is riskiest? What did you decide against? Is the package structure a good foundation without over-engineering?

```
git add . && git commit -m "Build: plan.md"
```

Start a fresh context (`/clear`), check `git branch` shows your branch, then:

> Implement docs/changes/<change-name>/plan.md, following its order of work. Write the tests in its Proof section and run them as you go. Leave the commits to me.

```
git add . && git commit -m "Build: <change-name>"
```

### Step 4: Test (engineer + QA hat)

> Make sure npm test runs all the unit and end-to-end tests and fails if any fail. Add it to AGENTS.md, run it, fix failures until it passes, and show me the output.

> Start the app, use Playwright to compare it with the chosen mockup, and fix what differs. Show me the screenshots.

Run `npm test` yourself, open the app, and check every success criterion in the intent.

```
git add . && git commit -m "Test: check command"
```

### Step 5: Deploy (reviewer + release manager hat: accountability)

Write `docs/REVIEW.md` **yourself** (passes for bugs, security, matches spec/plan; what counts as Important; at most 5 nits). Then `/clear` and:

> Review this branch against main with docs/REVIEW.md. Report only, skip style.

> Fix the Important findings and add tests for them.

Repeat the review until it is clean. Then you, not the agent, merge:

```
git add . && git commit -m "Deploy: review fixes"
git checkout main && git merge <change-name> && git branch -d <change-name>
git push origin main
```

### Step 6: Maintain (product owner hat)

Use the app like a real user, then:

> Here's what I noticed using the app: <notes>. Add these to docs/STATUS.md under Ideas for later, one line each.

Each idea becomes the intent for the next change: back to Step 1.

### Step 7: Build the harness once (its own branch, `git checkout -b harness`)

Give these prompts one at a time and commit after each:

1. > Reorganize the docs ready for future changes: keep docs/spec.md as the living description of the whole product (split details into docs/specs/ when it grows), put each change's intent.md and plan.md in docs/changes/<branch>/, and update AGENTS.md to read spec.md first and only the current change's folder.
2. Write `docs/STANDARDS.md` yourself (your coding taste), then:
   > Point to docs/STANDARDS.md from AGENTS.md and add a line to docs/REVIEW.md to check changes against it.
3. > Add npm run check, which runs and fails on: Prettier and ESLint (TypeScript, React Hooks and accessibility rules); ruff format and ruff check; a maximum cyclomatic complexity per function; tsc and ty; gitleaks across the repo; npm test with unit coverage of at least 80%. Add npm run check:quick without the end-to-end tests, and npm run format. Fix what the checks find without weakening any rule; ask me before changing a rule.
4. > Add three hooks: a lefthook pre-commit hook that formats the staged files, then runs lint, types and gitleaks (no tests); an agent Stop hook that runs npm run check:quick and sends failures back to you, blocking only once; and an agent hook that blocks any edit to .env. Test each one and tell me how you tested it.
5. > Add .github/workflows/ci.yml with one job that runs on every push to any branch: install the gitleaks CLI and scan every commit first, then install Node and uv and run npm run check; upload the Playwright report if it fails. Use exact versions of actions that exist.
   > Then push a branch and **watch the Actions tab until it is green**.
6. Prove the secret scan: on a throwaway branch add `// const apiKey = "<32 random letters and digits>";`, try to commit (the hook blocks it), commit with `--no-verify` and push (CI fails), then delete the branch.
7. > Create docs/IMPROVE.md: at Deploy, after the review fixes, look at what went wrong (review findings, my corrections, failed checks); a mistake seen twice becomes a rule in AGENTS.md or REVIEW.md, or a check if a tool can catch it; keep a Seen once list; remove anything out of date; and as the last step, improve this file itself.
8. > Create two subagents in .claude/agents/: reviewer (reviews the branch against docs/REVIEW.md, report only) and ui-check (screenshots the app and compares it with the chosen mockup).

Merge: `git checkout main && git merge harness && git branch -d harness`.

### Step 8: Scale up when you need to

- **Parallel work:** `git worktree add ../my-app-feature-b -b feature-b` gives a second agent its own folder; an integration lead prepares `main` first and merges at the end.
- **Sign-off by risk:** low (none), medium (1 reviewer), high (2 reviewers).
- **Independent review:** ask a second agent from another vendor (e.g. Codex) to review the branch against REVIEW.md.
- **Splitting big tasks:** start a prompt with "Use a dynamic workflow to …" (Claude Code), or use agent teams for exploratory work.
- **Security:** keep agents away from the lethal trifecta (untrusted content + private data + external communication); least-privilege tokens; spend limits on keys.

### Cheat sheet

| When                         | Command                                    |
| ---------------------------- | ------------------------------------------ |
| New change                   | `git checkout -b <name>`                   |
| Fresh context between stages | `/clear` (or `/compact` to keep a summary) |
| Everything CI runs           | `npm run check`                            |
| Fast checks while iterating  | `npm run check:quick`                      |
| Fix formatting               | `npm run format`                           |
| Merge (human only)           | `git checkout main && git merge <name>`    |
| End of every change          | "Follow docs/IMPROVE.md."                  |
