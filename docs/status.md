# Status

*2026-12-30.*

## Where things stand

| Step (G12, G16) | |
|---|---|
| 1. Charter, core model, examples | **Done.** Eleven examples; every number in them built by hand and tested |
| 2. Reading trial | **Done**, 61 of 62 right, faults mended ([results](../trials/reading-1/results.md)). The mended texts have not been read again |
| 3. Prototype, slice 1: the Bookshelf | **Done, for review.** From text to a page in which its sizes and its text can be changed ([reference.md](reference.md)) |
| 4. Comparison with CadQuery | Next. See below |
| 5. Slice 2: the Keepsake box | Not started. Cutting, a hinge, a second engine |
| 6. Larger solver, exports, links | Not started |

Slice 1 reads boxes, and relations along the three directions. It has its own exact solver
and uses no geometry engine; OpenCascade is used to test it.

## For the maintainer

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

1. The comparison, small at first: a few tasks made only of boxes, the same for both, marked
   by where the parts are. CadQuery is known to agents from their training and this is not,
   so this side needs the reference, and the results have to say so.
2. Slice 2, the Keepsake box.
