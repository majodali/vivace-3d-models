# The core model

> Status: proposed. The ideas follow G1 to G12; the words and signs are a
> sketch, made to test the ideas on ten [examples](../examples/README.md).
> The prototype reads part of it ([reference.md](reference.md)).

## 1. The idea

A model is a **space** with **elements** in it. Elements have named
**places**, and **relations** between places say how big things are and where
they are. Whatever is not stated is worked out. What cannot be worked out is
**open**, and is reported.

## 2. Elements

| Element | Has | Takes up space |
|---|---|---|
| **point** | A position | No |
| **line** | A length. Straight or not, open or closed | No |
| **surface** | An area. Flat or not. A plane has no edge | No |
| **volume** | A volume, and a surface round it | No |
| **part** | What a volume has, and a material and mass | **Yes** |
| **zone** | What a volume has. Its purpose is to be kept clear, or measured, or placed against | No |
| **light**, **viewpoint** | A position, a direction, and what a renderer needs | No |

- **Only parts take up space.** Two parts that share some space are a
  problem, unless `may overlap:` says so and why. Anything may cross a line, a
  zone or a point.
- **A line, surface or volume can carry a value** that differs along it, such as
  a field's strength. A trajectory is a line that carries a time.
- **A model used in another** is one more element there. It keeps its own space.

## 3. Shapes and construction

A **shape** is exact, and has no place until an element has it: a box, a
cylinder, a cone, a ball, an outline pushed along or spun round a line, or a
shape from a file. A cylinder is a cylinder, whatever an engine makes of it.

A part or volume can be **made from** shapes:

| Word | The result is |
|---|---|
| `start with S` | S |
| `add S` | What there was, and S (union) |
| `keep within S` | Only what is also in S (intersection) |
| `cut S` | What there was, without S (subtraction) |
| `round EDGES: r` | Each edge that is named, and no other, replaced by a surface tangent to both its sides (G23) |

Steps are taken **in the order written**. This is the one place where order
matters, because joining and then cutting is not cutting and then joining.

A shape used in this way **takes up no space of its own** (G10). It can be
`endless` in a direction, has places like any other, and can be placed by
relations. So a hole has an axis, and that axis can be spoken of.

### 3.1 Outlines

An **outline** is lines that go round something flat, end to end. Each has a name, and says where it ends, seen from where it starts:

```
an outline spun round, standing, 82 mm across, 95 mm high
  starts on the axis
  foot: straight, out
  heel: an arc, 12 mm out and 12 mm up, tangent to foot and wall
  wall: straight, up
```

| Word | Means |
|---|---|
| `straight` | The shortest line between its ends |
| `an arc` | Part of a circle. It is settled by its two ends and the way it goes at one of them |
| `tangent to A` | It goes the same way as A where they meet |
| **pushed** | Every point of the outline goes as far, the one way that is said. What they pass through is the solid |
| **spun** | Every point goes once round the axis. `out` is away from the axis, and `in` toward it |
| **carried along a line** | A flat shape, square to the line, goes from its start to its end, and does not twist about it. The [Mug](../examples/mug.3d)'s handle. Not read yet |
| **hollow out S from A, leaving t** | What is further than t inside every side of S is taken away, and A is left open. The Mug's body. Not read yet |

A line goes the ways that it names and no other. How far can be left out if it follows from the rest. An arc has no word for its radius, as its ends and one
direction settle that, and a radius besides would be a second way to say the same.

### 3.2 What takes the place of an edge

Three words, by what a cut across the edge shows:

| Word | A cut across shows | Said with |
|---|---|---|
| `round` | An arc, tangent to both sides | Its radius |
| `bevel` | A straight line | How far from the edge it leaves each side. Not read yet |
| `blend` | A parabola, tangent to both sides | The same. Not read yet |

So each has a formula, and no engine is asked what it thinks is smooth (F24). The parabola is the simplest curve that is settled by where it leaves each side and by being tangent
there. It is a spline with three points, and the third is where the two tangents meet. An arc can do that only if it leaves both sides at the same distance. Of the Mug's handle, `10 mm along the handle, 6 mm along the wall`
is taken at each angle round the handle. Where three such strips meet at a corner is not settled.

## 4. Spaces, directions and places

**Directions.** A space has six: right and left, back and front, up and down.
(As coordinates, back is the positive y and up the positive z. Right is the
positive x as you face it: see 4.1.) `wide` is left to right, `deep`
is front to back, `high` is down to up, and `across` is through the middle of
something round. An element faces as its space does unless a relation or a joint
turns it.

**Places** come with the shape:

| Shape | Places |
|---|---|
| box | top, bottom, left, right, front, back; an edge by its two sides, "the top back edge"; a corner by its three; the middle |
| cylinder, cone | its axis, its side, its two ends, the middle; top, left and so on are the outermost there is in that direction |
| ball | its surface, its middle |
| outline, pushed or spun | each of its lines, which is a side, by its name; top, left and so on are the outermost there is in that direction; its axis, if it is spun |
| line | its start and end, its middle; of one that is drawn, its lines by their names |
| made from others | the places of the shapes it was made from, by their names; the edge "where A meets B" |
| a whole model | those of the smallest box round it |

- **Places belong to the element and turn with it.** An open lid's top may face
  the back.
- **A place is known by what made it**, not by a number. So changing a size does
  not make "the edge where the foot's top meets the upright's front" mean
  another edge.

**Units.** Every length and angle has one. A number without one is a count.

### 4.1 Whose left: viewpoints

Left and right depend on who is looking. Three standard viewpoints are defined here,
once, and a model names one (G14).

| `left and right:` | Where the looker is | Usual for | Also called |
|---|---|---|---|
| `as you face it` | In front, looking at its front | Boxes, cupboards, brackets, buildings seen from the street | House left, in a theatre |
| `its own` | In its place, looking out at its front | People, seats, cars, ships, clothes | Proper left, port, stage left |
| `on the map` | Above, with north away from them | Places outdoors. Also gives `north of`, `east of` and so on | |

- **A model that does not say uses `as you face it`,** and the tool says so.
- **A place goes with its element, a direction with the space the sentence is in.** In
  a room, "the chair's left" is the sitter's left, and "300 mm left of" is the room's.
- **The wrong one cannot be found by checking.** The mirror image of a model meets every
  relation that the model does. So the tool always tells whose left it took, and the
  view marks left and right on the floor.
- **Front is said, not seen.** A table, a ball or a garden has none of its own, and takes
  that of its space. `in front of` is always the space's front. In everyday speech it can
  also mean "between it and me", which is not used here.
- **A turn has the same trouble:** clockwise from one side is anticlockwise from the
  other. The language has no such word. It says which place moves where: `its front
  moving up`.

**Positions** can be stated: `1 m right of the corner and 2 m back from it`. A
position is always from a named place, never from an unspoken origin.

## 5. Rules: checks, relations, patterns

The same sentence can be used in three ways. Where it stands says which.

| Kind | Stands | Does |
|---|---|---|
| **Relation** | beneath an element, or under `relations:` | Makes it so. Sizes and positions are worked out from it |
| **Check** | under `must hold:` or `expect:` | Tests that it is so. Changes nothing |
| **Pattern** | `for n from 1 to 5`, `for every 2 m along ...` | Makes elements |

`must hold:` is for every version of a model. `expect:` is for the one in
front of you, and is right to the digits written. `refused:` gives a version
that a check should turn down, and the reason.

**A limit** is a check, and never a relation (G19): `the chair is at least 800 mm from the
shelf`, `overall height is at most 1.8 m`, `every part is at most 2.4 m long`. A size can
have a **range**, `height: 740 mm, from 450 to 1100 mm`. The model has to be sound all over it.

**`no parts float`** is the check that every part is linked to the structure as a whole,
directly or through others (G17). Two parts are linked if a face of one lies against a
face of the other, or by a joint. What holds a part up is physics' to say (G8).

A pattern `for every 2 m along a line` starts at the line's start. If the last step
does not come out at the end, that is reported, not hidden.

A model made from another by changing its sizes (`Low bookshelf: a Bookshelf`) keeps
all its rules, the checks among them.

### 5.1 Relations

| Said | Means |
|---|---|
| `A touches B` | They meet, and neither goes into the other |
| `A touches the middle of B` | A ball, at that one point. A box could touch it in many ways, so it says which side and what it is centred on |
| `A is level with B` | Both lie in one plane, or on one line |
| `A is 9 mm above B` | So far, in that direction. Also below, right of, left of, in front of, behind |
| `A is 9 mm inside B's left` | A's left is so far in from B's left. With several sides, each to each. Also outside |
| `A is centred on B, left to right` | Their middles are level in that direction |
| `P is 96 pm from Q` | So far apart, in any direction |
| `A's front faces left` | Turned exactly so |

**A distance with no direction can have more than one answer.** If nothing
else settles it, the model is undecided and the tool asks (G7).

**Relations have no order.** Taking parts one after another is one way of working
them out, and a solver is another. Neither changes what a model means.

**Worked out from the start:** where every element faces along the directions of
its space, each relation of position or size is a linear equation in one of
three directions. So are the ends of an outline's lines, and from those an arc follows without a root. Ten of the fourteen examples need little more than that before
anything turns. The first solver does only this, exactly ([reference.md](reference.md)).

### 5.2 What the tool says of a model

| | |
|---|---|
| **Sound** | Everything is worked out, and every check holds |
| **Open** | Something is not settled: "the knob can still slide left and right" |
| **Undecided** | There is more than one answer, and here they are |
| **Contradiction** | These relations cannot all be so |
| **Not sound** | A check fails. The model can still be measured and looked at |

Where a whole model is, and which way it faces, is not a question about it.

A size that was worked out is reported with the relations that settled it.

## 6. Joints and poses

- `fixed to X`: moves as X moves.
- `hinged to X: about LINE, its PLACE moving DIRECTION, called NAME, from A to B`:
  can turn so far, and NAME is how far it has,
  measured from where it stood against X at the start. When X moves, it goes along.

An element's relations say where it is when every joint is at its start, 0°
unless said. What it is fixed or hinged to says how it moves from there. An
element placed against something that moves must say which it is.

A **pose** gives each joint a value, or gives relations from which the values
are worked out. A check can be made `at` a pose, or `at every` value of a
joint. The second leaves no value out, and says how small a fault it can have missed (G22). Of several joints,
`at every left angle and right angle`, it is every combination.

Whether parts overlap is always looked at with every joint at its start, and in
each named pose. In between it is looked at if a check asks, and if none does, the
result says that it was not (G20).
`may overlap: A with B` excuses that pair and no other.

## 7. Materials, mass and appearance

`made of:` gives a material and its density. Mass, and the middle of mass,
follow. What stands or tips over is physics' to say.

`looks:` gives colour and finish. It never affects a measure.

**Allowance** is how far a made thing may differ from its size:
`allowance: 0 to +0.2 mm across`. **Error** is how far a calculation may be
out. A check `at every allowance` is about the first. Every measured result
states the second.

## 8. Transformations

A transformation makes a model, or a table, from a model. It says what it
keeps, and what it leaves out and why. **Between them these account for everything
in the model:** shapes, places, materials, joints and checks. One that is silent
about any of these is refused. The model it was made from is not
changed. A cutaway and an exploded view are transformations, and so is a cut
list. When to use one, and to show what, is for vivace-visualization (G3).

## 9. Open questions

1. **Saying whose left within a sentence**, as in `the chair's left, as you face it`.
   No example needs it yet.
2. **Time.** A trajectory carries a time, and physics owns time (G8). Whether a
   motion is a line, a run of poses or both is not settled.
3. **Shapes with no simple name**, such as a tree or a car's body, will come
   from files. How places are given to them is sketched only for ground.
4. **How much an author can define**: a new shape word, a new relation, a new
   joint. "Every word is defined in the core's terms" (G11) needs a way to do so.
5. **What a person may read otherwise than the tool** (G21). The tool refuses a sentence that its own rules
   can read in two ways. It cannot see that somebody else reads the one way differently. To be
   watched, and tried on readers:

   | Written | Meant | It could be taken for |
   |---|---|---|
   | `6 mm inside the tray's front and back` | 6 at each | 6 in all, 3 at each |
   | `level with the room's front` | Flush with it | At the same height |
   | `at least 800 mm from the shelf` | The shortest way between them | Middle to middle, or along the floor |
   | `at every left angle` | With the other hinges at 0° | Whatever the others do |
   | `at every left angle and right angle` | Every combination of the two | One after the other, or both at the same angle |
   | `no parts float` | All are linked to each other | All are held up |
   | `round the lid's edges` | All twelve, those underneath too | Those that can be seen |
   | `round the lid's top front edge`, once the upright edges are rounded | That one, which stops at the rounded corners | It goes on round them, as CAD programs have it |
   | `at most 2.4 m long` | Its longest side, whichever way that lies | From left to right |
   | `an arc, 4 mm in` | It ends level with where it starts | How far it goes up or down is left open, as what is not said is elsewhere |
   | `82 mm across`, of something spun | Twice as far as it goes out | How far the outline itself goes across |
   | `hollow out the body, leaving 4 mm` | Walls 4 mm thick, measured square to them | 4 mm measured level, which is the same only where a wall is upright |
6. **A model whose parts are models** has checks of its own and theirs. Which
   are tried again when it is used in a larger one?
7. **Where a rounded edge ends.** Two edges at a corner, three in one step, and an edge that comes to a rounded corner are settled (G23). Not settled are three
   by different radii, a corner where a post stands on a plate, and an edge that runs into a hole or ends at something round. It
   can stop there, go on or go round. Until this is settled the prototype refuses them. Nor is it settled how three blends meet at a corner (3.2).
8. **Roots** (G17). How a model names the objects that others must be connected to, and
   which parts belong to which. Until then there is one structure, the largest.
