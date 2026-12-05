# How we build: AI-SDLC course practices (short notes)

## Mindset

- Agents write code; humans own **intent, judgment, taste, accountability**. A human always merges.
- Adoption levels: 1 autocomplete, 2 personal agent, 3 team-wide shared process, 4 agents as team members, 5 autonomous agent teams. This repo targets 2–3 and is ready for 4.

## The six stages (Anthropic AI-native SDLC) — one branch per change, one commit per stage

| Stage    | Hat                       | Artifact                    | Practice                                                                                                                                                                  |
| -------- | ------------------------- | --------------------------- | ------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Plan     | Product owner             | `changes/<c>/intent.md`     | Agent interviews the human; add success criteria, including one that checks the problem statement                                                                         |
| Design   | Product owner             | `spec.md` + mockups         | Agent writes the spec and lists concerns; human reads the concerns and decisions; 3 HTML mockups, pick one                                                                |
| Build    | Engineer                  | `changes/<c>/plan.md`, code | Plan = what changes / order of work / risks / proof. Challenge it (traceability, structure). Then fresh context: "implement plan.md, test as you go, leave commits to me" |
| Test     | Engineer + QA             | test evidence               | One command runs everything; compare screenshots with the mockup; human tries it against the intent                                                                       |
| Deploy   | Reviewer, release manager | `REVIEW.md` pass            | Agent reviews branch vs main against the policy; fix, repeat until clean; human merges                                                                                    |
| Maintain | Product owner             | `STATUS.md`                 | Findings feed the next intent                                                                                                                                             |

- Use the strongest model for Plan and Design; clear or compact context between stages.

## Harness engineering (agent = model + harness)

1. **Shared setup** in the repo: `AGENTS.md`, `.claude/settings.json`, skills (brand), MCP config.
2. **Repo as memory**: short `AGENTS.md` with progressive disclosure; living `spec.md` (split into `specs/` as it grows); `changes/<c>/` for history.
3. **Standards**: `STANDARDS.md` (taste) + enforced checks: Prettier/ESLint/tsc, ruff format/check, ty, tests + coverage, gitleaks.
4. **Feedback loops**: agent Stop hook runs `check:quick`; hook blocks `.env` edits; lefthook pre-commit; CI on every push (can't be skipped).
5. **Security**: secret scanning, least-privilege permissions, sandboxes, spend-limited keys.
6. **Discipline**: `IMPROVE.md` post-mortem after each change ("fix the harness, not just the bug"), including recursive self-improvement (improve the improve recipe).

## Agents

- Subagents (`.claude/agents/*.md`): fresh context and focused (reviewer, ui-check). They don't remember the main conversation.
- Dynamic workflows ("ultracode"): scripted parallel subagents for splittable work. Agent teams: experimental and unpredictable.
- Use a second agent (e.g. Codex) for an independent review.

## Teams and scale (week 2)

- Industry SDLCs (Anthropic, AWS AI-DLC v2, Google, OpenAI, Atlassian) all map to the same six stages. AWS adds Intents → Bolts → Units, approval gates, 11 scopes and 14 agent personas.
- Parallel work: an integration lead prepares main first (shared code, separate test ports); each developer works in their own `git worktree`; the lead merges and resolves conflicts.
- Sign-off by risk: low = none, medium = 1 reviewer, high = 2 (Anthropic); or a second human approves every PR (Stripe).
- Large codebases: hierarchical docs, run scoped tests while iterating, watch for agents gaming tests.
- Security: managed settings, MCP/LLM gateways, avoid the lethal trifecta (untrusted input + private data + external comms).
- Software factory: labelled issues → cloud agents on GitHub Actions → PRs → human review.

## Agent pitfalls to watch

Confident made-up facts, over-engineering, jumping to conclusions, rabbit holes on long tasks, outdated knowledge, context rot, skills atrophy.
