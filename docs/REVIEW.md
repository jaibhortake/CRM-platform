# Review policy

Every change is reviewed before it merges to main. The reviewer (agent or human) reviews the branch against main and reports; the human accountable for the change decides and merges.

## Separate passes

1. **Bugs**: logic errors, unhandled edge cases, data loss, race conditions, wrong maths with money.
2. **Security**: injection (SQL, HTML), secrets in code, unsafe input handling, overly broad access.
3. **Matches the docs**: the code does what `docs/spec.md` and the change's `plan.md` say. Flag code not described by spec.md, and spec items with no code or test.
4. **Standards**: follows `docs/STANDARDS.md`.

## Reporting

- **Must fix** (blocks the merge): anything from passes 1–3 that is real.
- **Nits** (do not block): at most 5, the most useful first. Skip pure style that the formatters handle.
- For each finding: file, line, what is wrong, a concrete failure scenario.
- Repeat the review after fixes until there are no must-fix findings.
