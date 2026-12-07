# Intent: Pipeline Health & Forecast Calibration

## Problem

The salesperson can see every deal, but not which deals are quietly going cold, and nobody checks whether our stage probabilities (Lead 5%, Qualified 20%, Proposal 40%, Negotiation 70%) match what actually happens. The forecast may be wrong in either direction.

## Proposed outcome

1. **Health**: every open deal gets health flags and a rank, so "what needs doing next" is a list, not a hunt.
2. **Calibration**: for each open stage, compare the assumed probability with the real win rate of closed deals that reached that stage, and suggest a value.

## Decisions (from the Plan interview)

- A deal is flagged when: **no activity for 14+ days**, **close date already passed**, or **stuck in the same stage for 30+ days**. Having no open task is not a flag.
- Shown on a new **Health** page (ranked list + calibration table) and as a **badge on pipeline cards**.
- Calibration **only shows and suggests**; probabilities stay as the human set them. A human decides any change.
- A stage needs **at least 5 closed deals** that reached it; below that it says "not enough data" and shows the count.

## Constraints

- No API keys or new services. No new dependencies unless the plan justifies one.
- Days in stage and real win rates need the history of stage changes: record every stage change from now on (a new table, added by migration), and give the sample data a realistic history.
- All numbers are computed in the backend; existing behaviour is unchanged.

## Not in this change

- Editing probabilities in the app, notifications or email, AI/LLM features.

## Success criteria

1. `npm run check` passes.
2. With the sample data, the Health page lists flagged deals, worst first, and each shows why it is flagged.
3. Risky deals show a badge on the pipeline board.
4. The calibration table shows assumed vs real win rate, the closed-deal count, and a suggestion or "not enough data" per stage.
5. Someone new can answer "which deals need attention today, and is our forecast too optimistic or too pessimistic?" within two clicks (checks the problem statement).
