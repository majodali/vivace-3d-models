# The core model

> Status: proposed. The ideas follow G1 to G12; the words and signs are a
> sketch, made to test the ideas on ten [examples](../examples/README.md).
> Nothing reads them yet.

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
| `round EDGE: r` | The edge replaced by a surface tangent to both sides |

Steps are taken **in the order written**. This is the one place where order
matters, because joining and then cutting is not cutting and then joining.

A shape used in this way **takes up no space of its own** (G10). It can be
`endless` in a direction, has places like any other, and can be placed by
relations. So a hole has an axis, and that axis can be spoken of.

## 4. Spaces, directions and places

**Directions.** A space has six: right and left, back and front, up and down.
Left and right are those of someone who looks at the front. (As coordinates,
right, back and up are the positive x, y and z.) `wide` is left to right, `deep`
is front to back, `high` is down to up, and `across` is through the middle of
something round. An element faces as its space does unless a relation or a joint
turns it.

**Places** come with the shape:

| Shape | Places |
|---|---|
| box | top, bottom, left, right, front, back; an edge by its two sides, "the top back edge"; a corner by its three; the middle |
| cylinder, cone | its axis, its side, its two ends, the middle |
| ball | its surface, its middle |
| line | its start and end, its middle |
| made from others | the places of the shapes it was made from, by their names; the edge "where A meets B" |
| a whole model | those of the smallest box round it |

- **Places belong to the element and turn with it.** An open lid's top may face
  the back.
- **A place is known by what made it**, not by a number. So changing a size does
  not make "the edge where the foot's top meets the upright's front" mean
  another edge.

**Units.** Every length and angle has one. A number without one is a count.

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

A pattern `for every 2 m along a line` starts at the line's start. If the last step
does not come out at the end, that is reported, not hidden.

A model made from another by changing its sizes (`Low bookshelf: a Bookshelf`) keeps
all its rules, the checks among them.

### 5.1 Relations

| Said | Means |
|---|---|
| `A touches B` | They meet, and neither goes into the other |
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
three directions. Seven of the ten examples need little more than that before
anything turns. It is what the first solver should do, and it can be exact.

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
joint. The second is tried at many values, and the result says how many.

Whether parts overlap is always looked at with every joint at its start, and in
each named pose. In between it is looked at only if a check asks, and the result says
if none did. `may overlap: A with B` excuses that pair and no other.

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

1. **`must hold:`** has the meaning it has in vivace-transformations, a test.
   In vivace-visualization `must:` is also a wish the layout tries to meet,
   which here is a relation. The words are close and the meanings are not.
2. **Time.** A trajectory carries a time, and physics owns time (G8). Whether a
   motion is a line, a run of poses or both is not settled.
3. **Shapes with no simple name**, such as a tree or a car's body, will come
   from files. How places are given to them is sketched only for ground.
4. **How much an author can define**: a new shape word, a new relation, a new
   joint. "Every word is defined in the core's terms" (G11) needs a way to do so.
5. **Whose left?** Left is that of someone looking at the front (§4), as with a
   cupboard. For a car, a chair or a person, left is commonly their own, which is
   the other side.
6. **`level with`** is said of heights, and also of sides that are flush. No reader
   was misled, but "level with the room's front" sounds like a height.
7. **A model whose parts are models** has checks of its own and theirs. Which
   are tried again when it is used in a larger one?
