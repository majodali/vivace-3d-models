# Status

*2026-12-30.*

## Where things stand

| Step (G12) | |
|---|---|
| 1. Charter, core model, examples | **Done, for review.** Ten examples; every number in them built by hand and tested |
| 2. Trials | Reading: **done**, 61 of 62 right, faults mended ([results](../trials/reading-1/results.md)). Comparison with CadQuery: not started, see below |
| 3. Prototype | Not started. Nothing reads the notation |
| 4. Larger solver, exports, links | Not started |

## For the maintainer

**Asked:**

1. **Order of work.** The comparison with CadQuery needs models that can be run, or it can
   only be marked by eye. *Recommended:* after the first slice of the prototype. This
   changes G12.
2. **The first slice.** *Recommended:* the Bookshelf, from text to a view in which its sizes
   can be changed. It has sizes, relations, a size worked out, a pattern, checks and a
   version refused, and needs only the linear solver (F5). The Keepsake box is second:
   it adds cutting, a hinge and a second engine.

**Chosen while writing, open to correction:**

- The words. `add`, `cut`, `keep within`, `round`; `touches`, `level with`, `inside`;
  `part` for what takes up space and `zone` for what is to be kept clear.
- Construction is in the order written. Relations are in no order.
- Relations say where a part is when its joints are at the start. Joints say how it moves
  from there.
- Left is the left of someone looking at the front.
- Two parts that overlap are a problem unless that pair is excused.
- The file ending `.3d`.

**Not settled:** the open questions in [model.md, section 9](model.md#9-open-questions), and
a licence for this repository. Vivace and vivace-transformations are CC0; OpenCascade's
build for JavaScript is LGPL, which matters only if it is handed on with the tool.

## Next

1. Slice 1, the Bookshelf: reader, linear solver, checks, view.
2. Slice 2, the Keepsake box.
3. Then the comparison, on models of those two kinds.
