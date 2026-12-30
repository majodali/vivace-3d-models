# Status

*2026-12-30.*

## Where things stand

| Step (G12, G16) | |
|---|---|
| 1. Charter, core model, examples | **Done.** Eleven examples; every number in them built by hand and tested |
| 2. Reading trial | **Done**, 61 of 62 right, faults mended ([results](../trials/reading-1/results.md)). The mended texts have not been read again |
| 3. Prototype, slice 1: the Bookshelf | **Done, for review.** From text to a page in which its sizes and its text can be changed ([reference.md](reference.md)) |
| 4. Comparison with CadQuery, on boxes | **Done.** Agents can write the notation. No difference in accuracy, and the smaller model was slower with ours ([results](../trials/comparison-1/results.md)) |
| 5. Checks a model can ask for (G17 to G19) | **Done, for review.** Nothing floats, limits on measures and on places, the range of a size |
| 6. Prototype, slice 2: the Keepsake box | **Done, for review.** Cuts, a ball, a hinge, checks at every angle, a second engine, and a page in which the lid opens |
| 7. Second comparison, on cuts, joints and other people's models | **Done.** The larger model does as well with either. The smaller one found all faults in motion with ours, and one of six with CadQuery. Most finished files of ours do not tell of those faults ([results](../trials/comparison-2/results.md)) |
| 8. Larger solver, exports, links | Not started |

The prototype reads boxes, boxes cut from boxes, balls, relations along the three directions, and
hinges. It has its own exact solver and its own geometry for these shapes. Manifold gives a second
opinion on what is turned, and OpenCascade is used to test both.

## For the maintainer

**Asked:**

1. **Should overlap be looked at as things turn, without being asked for?** In the second comparison
   ten finished files on our side hold a door or a panel that goes into another part within the range
   its hinge is given, and eight of the ten are "sound". *Recommended:* yes, each hinge through its own
   range, the others at 0°. The file itself says that the door goes to 110°, so an overlap on the way
   contradicts it, as one at rest does. Who means it can give the hinge a smaller range, or excuse the
   pair with `may overlap:`, which would then have to be read. It takes 0.15 s at most on those models.
   What happens only with two hinges turned would still be missed, and the result would say so. This also decides
   whether overlap at rest stays on without being asked for, which G18 left open. *Taken for
   now:* at rest yes, turning no.
2. **Should `its front and back are 6 mm inside the tray's front and back` be read?** Today it is
   `it is 6 mm inside the tray's front and back`. *Recommended:* yes, when both lists have the same sides. Then it has one meaning,
   and `are level with` and `touches` already take such lists. *Taken for now:* refused, and the message gives the other form.

**Chosen while building, open to correction:**

- `touches` is tested, not only solved: two sides that are level and do not meet are a fault.
- Checks and `because:` are compared by meaning to the digits written, so `gap is 197 mm` is
  right when the tool says `197.25 mm`.
- `with` is the only thing a version can change. Adding a part to one is refused for now.
- A model with a fault is still drawn, with the space that two parts share in red. One that
  cannot be worked out leaves the last good one on the page, faded, and says so.
- An edge along an edge does not link two parts for `no parts float`, and a face against a face
  does, however small.
- A range is tried at its ends and at steps between. A fault that shows only between two steps is
  missed. The result says what was tried.
- What goes along with what is said once for each part, and a part placed against one that moves has
  to say it. Otherwise a knob would stay in the air when the lid opens, and nothing would say so.
- What stands in a cut touches its sides from within: a tray's bottom touches the hollow's bottom.
- `at every lid angle` tries each whole degree. What happens only between two of them is missed.
- At an angle, only overlap, distance and overall size can be asked. Which way a turned side faces
  needs words that are not there yet.
- Turning a hinge on the page changes the picture and not the model.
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

## Known gaps

- Reports are in mm to three places. That is no use for a molecule, or for a landscape.
- The first cylinder that is cut or turned needs a full engine, in the page as well
  ([findings.md, F13](findings.md)).
- `cut` is the only construction that is read. `add`, `keep within` and `round` are not.

- Hinges are tried one at a time. For several together there is only `--at`, one state at a time.
- No pattern over two counts, such as bays and shelves. No `may overlap:` yet, though [model.md](model.md) has it.

## Next

1. The two rulings above.
2. Slice 3. *Recommended:* the Shelf bracket, with cylinders, rounding and allowances. It is the
   first that needs a full engine, and the first for CAD/CAM. The Desk lamp, with its chain of joints and a pose
   that is solved, would follow.
