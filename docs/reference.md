# What the prototype reads

The notation as it runs today: boxes, boxes with boxes cut from them, and balls, placed by
relations, fixed and hinged. The core model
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
without a network. In it, sizes and text can be changed, hinges can be turned, and everything is worked out again.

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
| `relations:` | What settles sizes and places. They can also stand right beneath a part, without the word `relations:`, and there `its` and `it` are that part |
| `may float:` | Names, or `each shelf` for those of a pattern, with commas. `no parts float` then passes over them |
| `must hold:` | Tested in every version. Settles nothing |
| `expect:` | True of the model as written, to the digits written: 413 mm is said of 412.5, and 412.4 is not. Settles nothing either |
| `refused:` | A version that is to fail, and why. If it fails for another reason, that is told |
| `with SIZE: AMOUNT` | In a version of another model, the one thing it changes |

Beneath a part, along with its relations and `made of:`

| | |
|---|---|
| `cut NAME: a box` | Takes that box away. What is beneath it says where, and there `its` and `it` are the cut. It has sides like any other box, which any sentence can name, and takes up no space |
| `fixed to PART` | Goes along when PART moves |
| `hinged to PART: about EDGE, its SIDE moving WAY` | Turns. EDGE is as in `the body's top back edge`, or `its left front edge`. WAY is `up`, `down`, `to the left`, `to the right`, `to the front` or `to the back`, and is where that side sets off to as the angle grows. One line beneath: `called NAME, from 0° to 100°` |

Relations say where everything is with every hinge at 0°. A part is fixed or hinged once. One
that is placed against a part that moves has to say what it goes with.

**Units:** pm, nm, µm, mm, cm, m, km; mm3, cm3, m3; mg, g, kg, t; kg/m3, g/cm3; ° or degrees. A number with no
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

## Sentences

A, B are parts; a side is `left`, `right`, `front`, `back`, `bottom` or `top`.

| | |
|---|---|
| `A's bottom touches B's top` | Level, facing each other, and with some of each against the other |
| `A touches the middle of B's top` | Of a ball A |
| `A's left, front and back are level with B's` | Each with the same side of B. One side can be level with another: `A's top is level with B's bottom` |
| `A's bottom is 9 mm above B's top` | Also `below`, `right of`, `left of`, `in front of`, `behind` |
| `A is 9 mm inside B's left and right` | Each side of A, from the same side of B. The same is `A's left and right are 9 mm inside B's left and right`, with the same sides in the same order. Also `outside`, and of one side: `A's top is 9 mm inside B's top` |
| `A is centred on B, left to right` | Also `front to back`, `up and down`, or several. With none, all three |
| `gap is 300 mm` | Two amounts |

These only test, so they stand in `must hold:` and `expect:`. Nothing is moved or resized to
meet one.

| | |
|---|---|
| `gap is at least 300 mm` | Also `is at most`, `is more than`, `is less than`. They can stand in place of `is` or `are` with any amount above and below, as in `A's front is at least 1 m behind B's front` |
| `overall height is at most 1.8 m` | Also `overall width`, `overall depth`, `mass`, and `A's volume` |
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

**What stands in a cut** touches its sides from within: `its bottom touches the hollow's bottom`.

In `expect:`, also `overall: AMOUNT wide, AMOUNT deep, AMOUNT high`.

A sentence is read in every way it can be. If there are two, it is refused and both are told.

## What it answers

| | |
|---|---|
| **sound** | Everything is settled, and nothing is wrong |
| **not sound** | Everything is settled, and a check fails, two parts overlap, or a size comes out as nothing or less |
| **open** | Something is not settled. Told once for each relation that is missing |
| **contradiction** | Lines that cannot all be so, which are named. Without any one of them, the others could be |
| **cannot be read** | With the line, and the name that was probably meant |

Two parts that overlap with every hinge at 0° are always wrong here. Excusing a pair is not read yet.

**What was not looked at** is listed after the checks, each with the sentence that asks for it: overlap
as a hinge turns, and whether anything floats. The first line counts them: `sound, but 2 things were not looked at`. After them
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
