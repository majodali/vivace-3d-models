# What the prototype reads

The notation as it runs today: boxes, balls and cylinders, and parts made from several of them by adding,
keeping within, cutting and rounding, all placed by relations. What is made of boxes, and whole balls, can be hinged. The core model
([model.md](model.md)) goes much further. Anything it has that is not here is refused
by name, never passed over.

## Running it

```bash
node src/cli.ts check examples/bookshelf.3d
```
```bash
node src/cli.ts check examples/bookshelf.3d "Low bookshelf" --with "shelves: 4" --with "width: 1 m"
```
```bash
node src/cli.ts view examples/bookshelf.3d -o bookshelf.html
```

`--parts` adds how big each part is and where. `--at "lid angle 45°"` tells the same with a hinge turned
so far, and which parts overlap there. It can be given once for each hinge, which turns them together. `check` ends with 0 if everything the file says of itself is so, 1 if something is not,
and 2 if the file cannot be read. `view` writes one page that needs nothing else and works
without a network. It is 0.7 MB, or 11 MB if there is something round in the model to be made. In it, sizes and text can be changed, hinges can be turned, and everything is worked out again.

## A file

```
# A remark, to the end of the line
model Rack
  about: boards between two sides
  left and right: as you face it

  sizes:
    width: 600 mm, from 300 to 900 mm
    height: 1 m
    shelves: 4
    gap: worked out

  made of: pine, 500 kg/m3

  part left side: a box, 18 mm wide, 200 mm deep, height high
  part right side: a box, 18 mm wide
    its right is width right of the left side's left
    its front, back, top and bottom are level with the left side's

  part shelf {n}, for n from 1 to shelves: a box, 18 mm high
    its left touches the left side's right
    its right touches the right side's left
    its front and back are level with the left side's

  relations:
    shelf 1's bottom is level with the left side's bottom
    shelf {n}'s bottom is gap above shelf {n - 1}'s top, for n from 2 to shelves
    the last shelf's top is level with the left side's top

  must hold:
    gap is at least 200 mm
      because: a paperback needs it
    no parts float
    overall height is at most 1.8 m
    every part is at most 1200 mm long
    shelf 1 is at least 20 cm from shelf 2

  expect:
    gap is 309.3 mm
    overall: 600 mm wide, 200 mm deep, 1000 mm high

  refused:
    with shelves: 6
      because: gap is 178.4 mm, and must be at least 200 mm

model Low rack: a Rack
  with height: 500 mm
  with shelves: 3

model Tin
  part body: a box, 100 mm wide, 60 mm deep, 40 mm high
    cut hollow: a box
      it is 2 mm inside the body's left, right, front, back and bottom
      its top is level with the body's top

  part lid: a box, 2 mm high
    its bottom touches the body's top
    its left, right, front and back are level with the body's
    hinged to the body: about the body's top back edge, its front moving up
      called opening, from 0° to 120°

  part bead: a ball, 6 mm across
    it touches the middle of the lid's front
    fixed to the lid

  must hold:
    no parts float
    no parts overlap, at every opening
    the bead is at least 35 mm from the body, at opening 90°

  expect:
    at opening 90°, overall: 100 mm wide, 64 mm deep, 106 mm high

model Hook
  made of: brass, 8500 kg/m3

  part plate:
    start with upright: a box, 40 mm wide, 4 mm deep, 60 mm high
    add ledge: a box, 40 mm wide, 20 mm deep, 4 mm high
      its left and bottom are level with the upright's
      its back touches the upright's front
    cut screw hole {end}, for end in top, bottom: a cylinder, 5 mm across, lying front to back, endless
      its axis is centred on the upright, left to right
      its axis is 14 mm inside the upright's {end}
      allowance: 0 to +0.1 mm across
    round the edge where the ledge's top meets the upright's front: 3 mm

  part peg: a cylinder, 10 mm across, 30 mm high, standing
    its axis is centred on the ledge, left to right
    its axis is 8 mm inside the ledge's front
    its bottom touches the ledge's top

  must hold:
    each screw hole's side is at least 11.4 mm inside the upright's top and bottom, at every allowance
    no parts float

  expect:
    the plate's volume is 12720 mm3
    the peg's surface is 1099.6 mm2
```

Each level is indented by two spaces. A model can say these, in any order, each once
apart from `part` and `with`:

| | |
|---|---|
| `about:` | What it is, for a reader |
| `left and right:` | Whose: `as you face it`, which is taken if nothing is said, or `its own`, those of someone sitting in it or of the thing itself, looking out of its front ([model.md, 4.1](model.md#41-whose-left-viewpoints)) |
| `sizes:` | `NAME: AMOUNT`, or `NAME: worked out`. A length or a count. `NAME: AMOUNT, from AMOUNT to AMOUNT` gives the **range** it may have |
| `made of:` | `NAME, DENSITY`. Of all parts, or beneath a part of that one |
| `part NAME: a box` | With none, some or all of `AMOUNT wide`, `deep`, `high`. An amount is a number with a unit, or a size by its name |
| `part NAME: a ball` | `AMOUNT across`, or settled by relations. Its top, left and so on are its outermost points |
| `part NAME: a cylinder` | `AMOUNT across`, and which way it lies: `standing`, with `AMOUNT high`, or `lying front to back` or `lying left to right`, with `AMOUNT long` |
| `part NAME: an outline spun round` | Made from the lines beneath it, spun round an axis. `AMOUNT across`, and which way it lies, as of a cylinder ([below](#outlines)) |
| `part NAME: an outline pushed left to right` | Or `pushed front to back`, or `pushed up`. Made from the lines beneath it, pushed that way. With none, some or all of `AMOUNT wide`, `deep`, `high` |
| `part NAME:` | With nothing after it, the part is made from several shapes, in steps ([below](#a-part-made-from-several-shapes)) |
| `relations:` | What settles sizes and places. They can also stand right beneath a part, without the word `relations:`, and there `its` and `it` are that part |
| `may float:` | Names, or `each shelf` for those of a pattern, with commas. `no parts float` then passes over them |
| `must hold:` | Tested in every version. Settles nothing |
| `expect:` | True of the model as written, to the digits written: 413 mm is said of 412.5, and 412.4 is not. Settles nothing either |
| `refused:` | A version that is to fail, and why. If it fails for another reason, that is told |
| `with SIZE: AMOUNT` | In a version of another model, the one thing it changes |

Beneath a part, along with its relations and `made of:`

| | |
|---|---|
| `cut NAME: a box` | Takes that box away, and so with a ball or a cylinder. What is beneath it says where, and there `its` and `it` are the cut. It has sides like any other box, which any sentence can name, and takes up no space |
| `fixed to PART` | Goes along when PART moves |
| `hinged to PART: about EDGE, its SIDE moving WAY` | Turns. EDGE is as in `the body's top back edge`, or `its left front edge`. WAY is `up`, `down`, `to the left`, `to the right`, `to the front` or `to the back`, and is where that side sets off to as the angle grows. One line beneath: `called NAME, from 0° to 100°` |

### Outlines

An outline is lines that go round something flat. Spun round an axis or pushed in a direction, it makes a solid.

```
model Knob
  part knob: an outline spun round, standing, 30 mm across
    starts on the axis
    foot: straight, out
    side wall: straight, 4 mm up
    dome: an arc, 15 mm in and 6 mm up, ending in

  expect:
    overall: 30 mm wide, 30 mm deep, 10 mm high
    the knob's volume is 5061.1 mm3

model Doorstop
  part wedge: an outline pushed left to right, 40 mm wide
    sole: straight, 120 mm to the back
    heel: straight, 30 mm up
    slope: straight, to the front and 25 mm down
    toe: straight, down
```

| | |
|---|---|
| `starts on the axis` | First line of an outline that is spun. Or `starts 20 mm from the axis`, and the result has a hole through it |
| `wall: straight, 20 mm up` | A line, its name, and where it ends, seen from where it starts |
| `slope: straight, 4 mm to the back and 3 mm down` | One that slopes |
| `wall: straight, up` | How far is worked out |
| `heel: an arc, 12 mm out and 12 mm up, tangent to foot` | Part of a circle. Where it ends, and which way it goes at one end, settle all of it, its radius too |
| `heel: an arc, 12 mm out and 12 mm up, tangent to foot and wall` | The same, and that it is tangent to the second is tested |
| `dome: an arc, 15 mm in and 6 mm up, ending in` | Which way it goes at one end, in words: `starting up`, `ending to the left` |

- **Each line starts where the one before it ends.** The last one ends where the first one starts, or on the axis if the first one starts there.
- **A line goes the ways that it names, and no other.** So `an arc, 4 mm in` ends at the height at which it starts.
- **Directions.** An outline that is pushed has the four that it is not pushed in. One that is spun has `out` and `in`, which are from the axis and toward it, and the two
  along the axis.
- **What is left out is worked out**, from the other lines, from how large the whole is said to be, or from relations. If nothing settles it, that is told.
  `10 mm to the right and up` is refused, as the 10 mm can be meant for one way or for the whole line. `up and 10 mm to the right` is read.
- **The name of a line is the name of a side.** `its floor is 4 mm above its foot` is read where a line lies square to a direction. One that slopes, and an arc, are in no one place. Which way a line faces is not
  worked out, so `touches` is not said of it: `is level with` is. Names such as `top` and `start` are not free.
- **Its other places** are as far as it goes each way, by the words for a box. One that is spun has an axis as well.
- **Refused, with what is wrong:** lines that cross, touch or go back over each other; an arc that comes out straight; a line that would go the other way than it says; an outline
  that comes to the axis before its end, or goes over it; two lines that turn right back at a corner, so that nothing is left of it there.
- An outline can be a part, or a shape that is added, cut or kept within, also `endless`. **Not read:** an allowance or a rounding of one, and a hinge in the same model. How far its lines
  go cannot hang on something that has an allowance, if anything is asked `at every allowance`.
- `--parts` tells of each line how far it goes, and the radius of each arc.

### A part made from several shapes

| | |
|---|---|
| `start with NAME: a box` | The first shape. A box, a ball, a cylinder or an outline, with the same after it as for a part |
| `add NAME: a box` | What there was, and this |
| `keep within NAME: a cylinder` | Only what is also in this |
| `cut NAME: a cylinder` | What there was, without this |
| `round the edge where A's top meets B's front: 4 mm` | One straight edge between two flat sides, of the shapes of this part. If it goes in, it is filled up to an arc, and if it sticks out, it is taken off to one. An edge of one box can also be written `round the lid's top front edge: 4 mm` |
| `round the lid's top front, top left and left front edges: 4 mm` | Several edges of one box, together |
| `round the lid's top edges: 4 mm` | The four round one side. So with `the lid's top and bottom edges`, eight, and `the lid's top and front edges`, seven |
| `round the lid's edges: 4 mm` | All twelve |

Steps are taken **in the order written**. A rounding before a cut and one after it are not the same.

- **Each shape has a name, and its own places.** Beneath it stand the relations that place it, and `its` and `it` are that shape. The
  part has no places of its own: "the bracket's top" could be the top of several things. `the bracket's volume`, `surface`, how `high` it
  is, and how far it is from another part are said of the part. A part that is one shape by its own line
  can be cut, and not added to, so that `the lid's top` stays the top of that shape.
- **`endless`** is said of a cylinder or a pushed outline to be cut, or to keep within. It has no ends then, and it goes right through.
- **A cylinder's places** are its two ends, called `top` and `bottom`, or `front` and `back`, or `left` and `right`, the outermost line in each
  other direction, by the same words, **its axis**, and **its side**, which is all the way round. So of a cylinder that lies, `its top` is the highest line of its side.
- **`allowance: 0 to +0.2 mm across`** beneath a shape says how much more or less than written it may come out. Of the axis nothing is
  allowed, only of the size. Everything is worked out at the sizes as written, and only what is asked `at every allowance` is tried with them.
- **Where rounded edges meet** (G23). Two at a corner run into each other, in one step or two, and by different radii if in two. Three make an eighth of a ball, and
  have to be named in one step. A rounding rounds the edges that are named and no others, so one that comes to an edge that was rounded before stops there in a crease, and the report says so.
  `the lid's top edges` go on round such a corner instead, if it is rounded by at least as much. So for a box with large round corners and a soft top: first
  `round the lid's left front, left back, right front and right back edges: 10 mm`, then `round the lid's top edges: 4 mm`. The report says how many edges each line rounded.
- **What is not read:** a rounding of an edge that goes on past what was named; one that comes to a hole
  or another shape; one that ends at something round; the third edge at a corner in a step of its own; and two that meet at a corner that is not one of a box, such as the foot of a post on a plate,
  unless the post's upright edge is rounded first. How each would end is not settled ([model.md, section 9](model.md#9-open-questions)). A hole or a cut can come after the rounding. Also not read: hollowing out, bevels, blends, a circle carried along a line, holes with a thread, and a hinge in a model with something round in it, other than a ball.
- A part that ends up in several pieces is told of, and is not a fault.

Relations say where everything is with every hinge at 0°. A part is fixed or hinged once. One
that is placed against a part that moves has to say what it goes with.

**Units:** pm, nm, µm, mm, cm, m, km; mm2, cm2, m2; mm3, cm3, m3; mg, g, kg, t; kg/m3, g/cm3; ° or degrees. A number with no
unit is a count.

**A name** is words, starting with a letter. It cannot have in it a word that sentences
are made with (`is`, `of`, `above`, `level`, a unit) and cannot be only a side: `left side`
is a name, and `left` is not.

**A pattern** is `for n from A to B`, on a part, a cut or a sentence. A and B are whole numbers,
sizes that are counts, or those and one number more or less. `{n}`, `{n - 1}` and
`{n + 1}` are filled in. The number goes in every name that the pattern makes, so a cut in
`part shelf {n}` is `cut notch {n}`, and beneath it the shelf is `shelf {n}`. `the last shelf` is the
last one made. From 1 to 0 makes none, which is fine as long as no sentence needs one, and `the last shelf` does.
There is no pattern over two counts, such as bays and shelves: write one for each bay.

`for side in left, right` goes through words. `{side}` is filled in, in the name as well as in sentences, so `its axis is 12 mm inside
the foot's {side}` says it of the left for one and of the right for the other. `each shelf` is said of every one that a pattern made, once in a sentence.

## Sentences

A, B are parts or the shapes they are made from; a side is `left`, `right`, `front`, `back`, `bottom` or `top`.

| | |
|---|---|
| `A's bottom touches B's top` | Level, facing each other, and with some of each against the other |
| `A touches the middle of B's top` | Of a ball A |
| `A's left, front and back are level with B's` | Each with the same side of B. One side can be level with another: `A's top is level with B's bottom` |
| `A's bottom is 9 mm above B's top` | Also `below`, `right of`, `left of`, `in front of`, `behind` |
| `A is 9 mm inside B's left and right` | Each side of A, from the same side of B. The same is `A's left and right are 9 mm inside B's left and right`, with the same sides in the same order. Also `outside`, and of one side: `A's top is 9 mm inside B's top` |
| `A is centred on B, left to right` | Also `front to back`, `up and down`, or several. With none, all three |
| `A's axis is 12 mm inside B's left` | Of a cylinder A. Its axis can stand for a side in all of these, with one side on the other end, or be `centred on B, left to right`. Not along itself |
| `A's axis is 30 mm right of B's axis` | Two axes that lie the same way. That they are `level` is refused, as they could be so in two directions: say `A is centred on B, up and down` |
| `gap is 300 mm` | Two amounts |

These only test, so they stand in `must hold:` and `expect:`. Nothing is moved or resized to
meet one.

| | |
|---|---|
| `gap is at least 300 mm` | Also `is at most`, `is more than`, `is less than`. They can stand in place of `is` or `are` with any amount above and below, as in `A's front is at least 1 m behind B's front` |
| `overall height is at most 1.8 m` | Also `overall width`, `overall depth`, `mass`, `A's volume`, and `A's surface`, which is all of it, within holes as well |
| `A's side is at least 8 mm inside B's left and right` | All round the cylinder A, so from where it comes nearest |
| `every part is at most 2.4 m long` | The longest way. Also `wide`, `deep`, `high`, and `A is at most 1 m high` |
| `A's front is behind B's front` | By however little. Also the other five directions |
| `A is at least 800 mm from B` | The shortest way between them |
| `no parts float` | Every part is linked to the structure as a whole, directly or through others. Two are linked by a hinge, where a face of one lies against a face of the other, or where a ball touches a face. An edge along an edge is not enough. The structure is the largest group of parts that are linked |
| `no parts overlap` | Looked at anyway |

**At an angle.** `no parts overlap`, `A is at least 5 mm from B` and the overall size can be asked
`at lid angle 90°` or `at every lid angle`, before the sentence or after it, with a comma. "Every" is
every angle from one end to the other, with none left out. `at every left angle and right angle` is every
combination of the two, and so on for more: `at every lean, bend and tilt`. Hinges that are not named are at 0°. Several hinges
at angles that are given are not read here, and `--at` does that. Unless it is asked, nothing is looked at but 0°, and the
result says so.

**At every allowance.** A distance in a direction can be asked `at every allowance`: `each bolt hole's side is at least 8 mm inside the
foot's left, at every allowance`. Every shape that has an allowance is then taken at both ends of it, in the combination that is worst, and the answer names it. Places move evenly
as sizes change, so nothing between the ends can be worse. Overlap, the shortest way between two parts, and the overall size are not tried at allowances yet.
Nor is a pin in its hole, other than by the distance from side to side.

**What stands in a cut** touches its sides from within: `its bottom touches the hollow's bottom`.

In `expect:`, also `overall: AMOUNT wide, AMOUNT deep, AMOUNT high`.

A sentence is read in every way it can be. If there are two, it is refused and both are told.

## What it answers

| | |
|---|---|
| **sound** | Everything is settled, and nothing is wrong |
| **not sound** | Everything is settled, and a check fails, two parts overlap, a size comes out as nothing or less, or a step cannot be taken, as where nothing is left |
| **open** | Something is not settled. Told once for each relation that is missing |
| **contradiction** | Lines that cannot all be so, which are named. Without any one of them, the others could be |
| **cannot be read** | With the line, and the name that was probably meant |

Two parts that overlap with every hinge at 0° are always wrong here. Excusing a pair is not read yet.

**What was not looked at** is listed after the checks, each with the sentence that asks for it: overlap
as a hinge turns, whether anything floats, and a distance from a shape with an allowance that is not asked at every one. The first line counts them: `sound, but 2 things were not looked at`. After them
come the ones that need a number, which are ranges of sizes and limits. None of it changes the verdict.

**Ranges.** A model is not sound if any version within its ranges is not. Each length is tried
at both ends and at steps between, each count at every number (21 of them, if it has more), and
the ends of all of them together, up to 256 versions. The result says how many were tried. A
version outside a range is refused.

**What it rests on.** Amounts are fractions, and the relations are equations solved
exactly, so nothing is lost to rounding: a failure by a thousandth of a millimetre is
told. When a number has been cut short, `about` is said. Each relation is then tried
again on the answer. Each size and place keeps the lines that settled it. The answers for
the Bookshelf, the Low bookshelf, the Armchair and 100 bookshelves of other sizes are the
same as OpenCascade gives for models built by hand
([test/examples.test.ts](../test/examples.test.ts)).

**Parts with something round in them** are made by an engine, OpenCascade. Volumes and surfaces are right to about one part in a million or better, and are told with no
more digits than that. Where a shape is, is still exact, with one exception: how far an arc bulges past a slanting line between its ends is a square root, and is right to 12 digits. The
result says so where it comes up. The engine's own test is put to every step, since it can be wrong and not say so
([findings.md, F21](findings.md)). A second engine, Manifold, then makes the same part out of flat faces, and if the two are further apart than those faces explain, that is
told as a fault, with both numbers. What lies against what is found by moving one part a thousandth of a millimetre and
asking whether it then goes into the other. An overlap is told with how much is shared and the space that it is in. What is made only of boxes needs no engine and is exact
([test/engines.test.ts](../test/engines.test.ts), [test/bracket.test.ts](../test/bracket.test.ts)).

**Turned parts.** After a quarter turn everything is still exact. At other angles, positions are
computed with numbers of about 15 digits, and two parts overlap if one goes into the other by more
than a billionth of their size. How far is the shortest way out again. For a body with cuts, that is
of its deepest piece, so the way out can be longer. `check` puts each of these questions to a second engine as well, Manifold,
and tells if the two do not agree. The page does not. Of a check at every angle it is asked at each whole degree of one hinge, or at
40 combinations of several, spread out. Both have been tried against OpenCascade,
on the Keepsake box and on 60 pairs of solids turned at random
([test/turned.test.ts](../test/turned.test.ts)).

**At every angle.** All the angles are taken at once. From how things are in the middle of them, and how far a corner can be carried
from there, follows a bound that nothing goes beyond. If that is not enough to say that two parts stay clear, the angles are halved, and
each half is looked at. So nothing falls between two steps. Only an overlap of less than a millionth of the model's size can be missed,
and the result says how much that is. One hinge is told with where it goes wrong, `from left angle 90.1° to 110°`, to a tenth of
a degree. Several are told with one combination, the worst. If the worst depth is not certain, it is `by at least` so much. What cannot be
settled in 100,000 looks at pairs of boxes does not hold, and is told as that. A least distance, a most and the overall size are found in
the same way ([test/sweep.test.ts](../test/sweep.test.ts)).

Where the whole model stands is not asked. Its front, bottom and left (or right, for
`its own`) are put at 0.
