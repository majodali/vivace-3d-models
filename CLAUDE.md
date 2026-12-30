# vivace-3d-models

A language for objects in space, in TypeScript. **Start with
[docs/status.md](docs/status.md):** where things stand, open questions, next steps.

- Test: `npm test`. Types: `npm run types`. Node 22.18 or later, no build step, so
  only TypeScript that can be erased (no `enum`, no parameter properties).
- Decisions on goals, meaning and notation are the maintainer's. Propose with a
  recommendation, ask, and log rulings in `docs/decisions.md` (G1, G2, ...).
- Raise issues, inconsistencies and gaps as they are seen, in the maintainer's
  rulings too.
- `src/`: outline → read → build → solve, work → check → tell. `src/view/` is the page.
  What it reads is in `docs/reference.md`; change the two together. What it does not
  read it refuses by name. Messages are pinned in `test/broken.test.ts`.
- Every number in an example is checked in `by-hand/`. Change the two together.
- Strict: text with two readings is refused with a reason, never guessed at.
- No code passes between this and Allegro (G5).
