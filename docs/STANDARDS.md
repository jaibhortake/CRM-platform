# Coding standards

Taste that tools can't check. The tools (`npm run check`) enforce formatting, lint, types, complexity, coverage and secrets.

- Name things so code reads without comments. Comment the _why_, never the _what_.
- Delete dead code; don't comment it out. Git keeps history.
- No abstraction until there are at least three real uses. Prefer a little duplication to a wrong abstraction.
- Keep plumbing (`core`) separate from domain code (`crm`); new modules (e.g. ERP) sit beside `crm`.
- Money is whole dollars, computed in the backend; the frontend only formats.
- Validate at the edge (pydantic schemas); trust data inside.
- Tests check behaviour users or the API can see, not implementation details. No brittle selectors; prefer roles and labels.
- Small functions; cyclomatic complexity at most 10.
- Plain business English in the UI: short, no exclamation marks, no emojis.
