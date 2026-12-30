# Status

*2026-12-30.*

## Where things stand

| Step (G12, G16) | |
|---|---|
| 1. Charter, core model, examples | **Done.** Eleven examples; every number in them built by hand and tested |
| 2. Reading trial | **Done**, 61 of 62 right, faults mended ([results](../trials/reading-1/results.md)). The mended texts have not been read again |
| 3. Prototype, slice 1: the Bookshelf | **Done, for review.** From text to a page in which its sizes and its text can be changed ([reference.md](reference.md)) |
| 4. Comparison with CadQuery, on boxes | **Done.** Agents can write the notation. No difference in accuracy, and the smaller model was slower with ours ([results](../trials/comparison-1/results.md)) |
| 5. Slice 2: the Keepsake box | Next. Cutting, a hinge, a second engine |
| 6. Larger solver, exports, links | Not started |

Slice 1 reads boxes, and relations along the three directions. It has its own exact solver
and uses no geometry engine; OpenCascade is used to test it.

## For the maintainer

**Asked:** should the tool point out a part that touches nothing? Two of the three builders who
used the notation objected that steps hanging in the air are "sound". What holds a part up is
physics (G8), but touching nothing is geometry. *Recommended:* yes, as a remark that leaves the model
sound, since a molecule or an exploded view is meant to be like that.

**Chosen while building, open to correction:**

- `touches` is tested, not only solved: two sides that are level and do not meet are a fault.
- Checks and `because:` are compared by meaning to the digits written, so `gap is 197 mm` is
  right when the tool says `197.25 mm`.
- `with` is the only thing a version can change. Adding a part to one is refused for now.
- A model with a fault is still drawn, with the space that two parts share in red. One that
  cannot be worked out leaves the last good one on the page, faded, and says so.
- The colours in the view are the viewer's. The language has no colour yet.

**Chosen while writing, still open to correction:**

- The words. `add`, `cut`, `keep within`, `round`; `touches`, `level with`, `inside`;
  `part` for what takes up space and `zone` for what is to be kept clear.
- Construction is in the order written. Relations are in no order.
- Relations say where a part is when its joints are at the start. Joints say how it moves
  from there.
- Two parts that overlap are a problem unless that pair is excused.
- The file ending `.3d`.

**Not settled:** the open questions in [model.md, section 9](model.md#9-open-questions).

## Next

1. Slice 2, the Keepsake box: cutting, a hinge, a check at every angle, a second engine.
2. A second comparison, on things with cuts and joints, and on changing somebody else's model. The
   first was too easy to show a difference. It should be run where this repository's instructions
   do not reach the builders.
