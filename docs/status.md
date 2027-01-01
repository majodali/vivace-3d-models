# Status

*2027-01-01.*

## Where things stand

| Step (G12, G16) | |
|---|---|
| 1. Charter, core model, examples | **Done.** Fourteen examples; every number in them built by hand and tested |
| 2. Reading trial | **Done**, 61 of 62 right, faults mended ([results](../trials/reading-1/results.md)). The mended texts have not been read again |
| 3. Prototype, slice 1: the Bookshelf | **Done, for review.** From text to a page in which its sizes and its text can be changed ([reference.md](reference.md)) |
| 4. Comparison with CadQuery, on boxes | **Done.** Agents can write the notation. No difference in accuracy, and the smaller model was slower with ours ([results](../trials/comparison-1/results.md)) |
| 5. Checks a model can ask for (G17 to G19) | **Done, for review.** Nothing floats, limits on measures and on places, the range of a size |
| 6. Prototype, slice 2: the Keepsake box | **Done, for review.** Cuts, a ball, a hinge, checks at every angle, a second engine, and a page in which the lid opens |
| 7. Second comparison, on cuts, joints and other people's models | **Done.** The larger model does as well with either. The smaller one found all faults in motion with ours, and one of six with CadQuery. Most finished files of ours do not tell of those faults ([results](../trials/comparison-2/results.md)) |
| 8. Movement without steps (G22) | **Done, for review.** `at every` leaves no angle out, and takes several hinges together |
| 9. Prototype, slice 3: the Shelf bracket | **Done, for review.** Parts made in steps, cylinders, rounding, allowances, surface, and a full engine, in the page too |
| 10. Roundings that meet at a corner (G23) | **Done, for review.** Several edges in one step, all round a side, and on round a corner. Kept as the defaults for boxes |
| 11. Construction, step 1: outlines (G24, G25) | **Done, for review.** Straight lines and arcs, pushed and spun: the Tumbler and the Wall hook. The Mug is written, and waits for steps 2 to 4 |
| 12. Larger solver, exports, links | Not started |

The prototype reads boxes, balls, cylinders and outlines that are pushed or spun, parts made from several of them, relations along the three directions, and
hinges. It has its own exact solver, and its own geometry for what is made of boxes and for whole balls. OpenCascade makes the rest. Manifold gives a second
opinion on that and on what is turned.

## For the maintainer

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
- Of several hinges a collision is told with one combination, the worst, and not with all the angles where it happens.
- What could not be settled does not hold. That has come up only where two parts of a random chain just touch.
- What was not looked at is told and counted, and changes no verdict (G20). Whether anything floats counts
  as one thing, so nearly every model has something there until it asks.
- At an angle, only overlap, distance and overall size can be asked. Which way a turned side faces
  needs words that are not there yet.
- Turning a hinge on the page changes the picture and not the model.
- A part made from several shapes has no top, left and so on of its own. One names the shape: "the foot's top". And a part that is one shape by
  its own line can be cut, and not added to, so that "its top" cannot come to mean two things.
- The top of a cylinder that lies is the highest line of its side. "Its side" is all the way round, so what is asked of it is asked where it comes nearest.
- That two axes are level is refused, as it can be so in two directions. The belt drive, which the prototype does not read yet, has such a sentence:
  `its axis is level with the small pulley's axis`.
- **A rounding rounds the edges that are named and no others.** One that comes to a corner that was rounded before stops there in a crease, and the report says so and how to
  go on round ([decisions.md, G23](decisions.md)).
- `top front edges` and `top and left front edges` are refused, as each can be read in two ways.
- An allowance changes nothing unless it is asked about, `at every allowance`. If nothing asks, that is told with what was not looked at.
- A part that ends up in several pieces is told of, and is not a fault.
- **A line of an outline goes the ways that it names and no other**, so `an arc, 4 mm in` ends level with where it starts. An arc is its end and the way it goes at one end, and there is no way
  to give a radius. The rest is in [decisions.md, G25](decisions.md).
- If the two engines do not agree, the model is not sound, and both numbers are told.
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
- A hinge and something round, other than a ball, cannot be in one model. The Desk lamp needs it.
- About one random part in 200 with something round in it cannot be made, mostly where something round only just touches a flat side. It is told, with
  the step ([findings.md, F21](findings.md)).
- A rounding as large as the side it is on is refused too, such as 5 mm on a board 5 mm thick, or 10 mm all round a box 20 mm high.
- All the edges of a box but those underneath take a list of eight. Only straight edges of boxes are rounded, and not the rim of a cylinder.
- A cut that takes nothing away, because it misses the part, is not told of.
- In the page, the size label at the left can be cut off when a model is much wider than it is deep.
- At every allowance only distances in a direction are tried, and not whether a pin still goes into its hole.
- No bevels, hollowing out, threads, blends, or shapes carried along a line. A cone is a spun outline, and has no word of its own yet.
- An outline has no allowance, and its edges cannot be rounded. Which way its lines face is not worked out, so `touches` is not said of them. How far its lines go cannot hang on
  something that has an allowance.
- For what is spun, the second engine agrees to 0.2 % and no closer.
- Several hinges at given angles are asked with `--at`, and not in a sentence. One that drives another cannot be said.
- Each version within a range is searched anew. A screen with three hinges and two ranges, 26 versions, takes 2 s, in the page too when its text
  is changed.
- No pattern over two counts, such as bays and shelves. No `may overlap:` yet, though [model.md](model.md) has it.

## Next

1. Construction, step 2 ([construction.md](construction.md)): `hollow out`, bevel, rounding a rim, any angle, mirror, repeat round an axis. *Recommended:* first what the Mug needs of it, hollowing out and
   rounding its brim, then step 3, which carries its handle.
2. Slice 4. *Recommended:* the Desk lamp, with its chain of joints, round things that turn, and a pose that is solved. Another way on is to write the Shelf bracket
   to a STEP file, which is what CAM takes, and is small now that the engine is there.
