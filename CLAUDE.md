# vivace-3d-models

A language for objects in space, in TypeScript. **Start with
[docs/status.md](docs/status.md):** where things stand, open questions, next steps.

- Test: `npm test`. Types: `npm run types`. Node 22.18 or later, no build step, so
  only TypeScript that can be erased (no `enum`, no parameter properties).
- Decisions on goals, meaning and notation are the maintainer's. Propose with a
  recommendation, ask, and log rulings in `docs/decisions.md` (G1, G2, ...).
- Raise issues, inconsistencies and gaps as they are seen, in the maintainer's
  rulings too.
- Every number in an example is checked in `by-hand/`. Change the two together.
- Strict: text with two readings is refused with a reason, never guessed at.
- No code passes between this and Allegro (G5).
