# Improve the harness

Run this at the end of every change (Deploy stage), after the review is clean.

1. **Post-mortem.** List what went wrong in this change: bugs the tests or review caught, wrong turns, rework, slow or flaky steps, anything the human had to correct.
2. **Find the cause in the harness.** For each item ask: which instruction, check, test or doc was missing or unclear, so that the agent could make this mistake?
3. **Fix the harness, not just the bug.** Add or sharpen a rule in `AGENTS.md` or `docs/STANDARDS.md`, a check in `npm run check`, a test, or a hook. Keep rules short and positive ("do X").
4. **Repeated mistakes.** Check the "Seen once" list in `docs/STATUS.md`. A mistake seen a second time must get an automated check, not just a rule. Add new first-time mistakes to the list.
5. **Record the run** in `docs/STATUS.md`: date, change, what you improved.
6. **Improve this recipe (recursive self-improvement).** Re-read these steps. If any step was unclear, missed something, or wasted effort this time, edit this file so the next run is better.
