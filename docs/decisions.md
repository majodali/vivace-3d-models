# Decisions

Rulings by the maintainer, newest last, numbered G to keep them apart from
Vivace's D, logic's L and visualization's V. A decision is changed by a new
entry that names the one it replaces.

All of these are of 2026-12-30.

## G1. What the model is for

Made objects are "an important driver", with CAD/CAM; so are architecture
and outdoor environments, a basis for physics simulation, and 3D scenes for
image generation, animation and interactive visualization, "while not having
to implement sophisticated animation, rendering or interactions itself".
"Keeping it general and capable at any scale is important." Models may
represent things that are not physical, such as field lines and paths.

The drivers "can be added over time, it's enough to keep them in mind so we
don't prevent them being satisfied". Made objects lead.

## G2. Placement is relative, and may be solved

"Relative placement and construction is important, including abstract
construction (based on solving constraints and loops)." Explicit positions
within a defined space are needed, "but we want to avoid that becoming a
burden". Locations, boundary lines, surfaces and volumes may be defined only
to position other things.

## G3. The line with vivace-visualization

That project "is for visual communication, and may use this project's models
for that purpose. This project is for formal, rule-based representation of
objects in 3D space." For cutaways and exploded views: "the formal
correctness of such views is within this project's domain, but their value
as communication elements stay with that project". So each is a
transformation here, which says what it keeps.

## G4. Independent of the engine; exact shapes

Being "engine agnostic" is "an important goal". The model holds exact shapes.
OpenCascade is used for exact work and exchange, and Manifold where speed
matters more. *Changed from the first recommendation*, which was Manifold
alone: see [findings.md](findings.md), F1.

## G5. TypeScript

For the whole project, not a mix with OCaml. *Why:* the engines, the viewer
and the model are then in one language, and the viewer can run the model.
*Cost:* it departs from Vivace's D1, which chose OCaml partly so that no code
would pass between Vivace and Allegro, whose kernel is TypeScript. Here that
is a rule to keep and no longer a fact of the language.

## G6. CAD/CAM is supported, not implemented

"Just like with other use cases, this model supports the functionality, but
doesn't need to implement capabilities like workflows and tool path
calculations."

## G7. The solver is early and small

It "should be present early on, but doesn't need all capabilities, and may
only solve for the simplest constraints initially". Capabilities are added
"as later use cases require them". Relations never imply an order. Where
there are several answers the tool does not choose: the author says which.

## G8. Physics depends on this, and the work goes both ways

The dependence is of capabilities. "In terms of workflow it can be a two-way
street." This project has shape, position, material, mass and joints; physics
has forces and time. They exchange documents in a stated form.

## G9. Rules are of three kinds, brought in step by step, with clearer names

Claims that are checked, constraints that are solved, and rules that
generate. *Names chosen since, open to correction:* **checks**,
**relations** and **patterns** ([model.md, section 5](model.md#5-rules-checks-relations-patterns)).

## G10. Construction by joining, common parts and cutting

"We should support constructive shape creation, using union/addition,
intersection, subtraction, etc. Of course, these are abstract construction
techniques." They do not go against G11: a shape used to make another takes
up no space of its own.

## G11. How the gaps are filled

Agreed as proposed:

1. Points, lines, surfaces and volumes are all elements, solid parts among
   them. Only parts take up space, so only parts can overlap.
2. Shapes may come from files or formulas, with named places added here.
3. Each model has its own space, so that a result does not depend on scale or
   on how far away things are; important checks use a second engine.
4. Error of calculation and allowance in making have different words.
5. Colour, finish, lights and viewpoints are recorded here. Rendering is not
   done here.
6. Units start here, and are shared when physics or mathematics needs them.
7. Every word of shape or placement is defined in the core's terms.

## G12. The order of work

Charter, core model and examples; trials with agents; a prototype, one example
at a time; later, a larger solver, exports and links to the logic and
transformations projects. "Build features incrementally, exploratively and
sensibly." The comparison in the trials is with CadQuery, not OpenSCAD.

Concerns, inconsistencies and gaps are to be raised as they are seen,
including in what the maintainer has said.

## G13. Shared words are defined, and their tensions noted

On words that mean something else in another Vivace project, such as `must hold:`
and `must:`: "we should define such terms and note tensions with other models, but
there's no need to adjust." They are in [words.md](words.md).

## G14. Viewpoints say whose left

"A key issue with 3D. We should define viewpoints/reference points to qualify those
terms where necessary. We'll end up with a small number of standard viewpoint
definitions and terms, so they won't need to be defined per model."

*Drafted since, open to correction:* three standard viewpoints, `as you face it`,
`its own` and `on the map` ([model.md, section 4](model.md#41-whose-left-viewpoints)).

## G15. The licence is a Creative Commons one

"We should add a suitable CC license." CC0 1.0 was taken, as in vivace and
vivace-transformations. *Why:* it is the only one of them that Creative Commons
recommends for software. Open to correction. The engines and the viewer's
library keep their own licences.

## G16. The Bookshelf first; the comparison after it

The first slice of the prototype is the Bookshelf, from text to a view in which its
sizes can be changed. The Keepsake box is second. The comparison with CadQuery
comes after the first slice, and not before the prototype as in G12: a model that
nothing can run could only be marked by eye.

## G17. Not floating is being connected to the structure as a whole

"Not floating means connected to the structure as a whole. Later we can define these
using one or more "root" objects and say which parts must be directly or indirectly
connected to which root." It is a check a model asks for, `no parts float`, and
needs no physics. Agreed with it: limits on any measure, limits on places, and
the range a size may have.

*Chosen since, open to correction:* a face against a face links two parts, and so does a
joint. An edge along an edge does not. With no root named yet, the structure as a whole
is the largest group of linked parts, and what is outside it floats. `may float:` excuses the
parts it names and no others.

## G18. The tool does not tell of what was not asked for

"We don't need to check for what users don't ask for, they'll figure it out." So a
result has no remark such as "it was not looked at whether anything floats", and none on
the angles between two poses.

*Read as:* overlap stays on without being asked for, since only parts take up
space (G11), and two that share some are a contradiction of that, as two heights would be.
Open to correction.

*Revisited* in G20: it is still not checked, and no verdict changes, but it is told.

## G19. A limit tests, and never solves

`is at least`, `is at most` and their like stand under `must hold:`. Nothing is moved or
resized to meet one. As a relation, a limit is refused, with this reason.

## G20. What was asked for and what was not are both listed

"I may need to revisit my "don't check what they don't ask for" rule. Perhaps in the report or prior to
running checks the checker should list all checks specified and not specified." It follows from
[comparison 2](../trials/comparison-2/results.md), where eight of ten finished files were "sound" about things that
collide as they turn.

*Built so, open to correction:* the report and the page list under "Not looked at" each check that this version knows and the
model does not ask for, with the sentence that asks for it. What needs a number, such as a limit or a
range, is listed after the rest. The first line of a report counts the ones that need none: `sound, but 3 things were not
looked at`. The verdict and the exit code are as before.

## G21. A list of sides can be said on both ends, or on one

"I agree with your second recommendation that both forms should be accepted. We'll need to keep our eyes on where
ambiguity may arise." So `its front and back are 6 mm inside the tray's front and back` is
`it is 6 mm inside the tray's front and back`.

*Read as:* only with the same sides in the same order on both ends, as `are level with` has it. Otherwise it is not clear which
goes with which, and it is refused. The sentences that a person may read otherwise than the tool are listed in
[model.md, section 9](model.md#9-open-questions).

## G22. Movement is looked at without steps, and with all hinges at once

"Ideally checking movement would involve generating a sweep volume and looking for collisions that way. Is that doable?"
Both that and a search by halving were tried ([findings.md, F19](findings.md)). "Build the search."

- `at every lid angle` is every angle, and not each whole degree.
- `no parts overlap, at every left angle and right angle` is every combination of the two, with any other hinge at 0°.
- "Not looked at" asks for all hinges together, as one line.

*Built so, open to correction:* "every" is said once, and the last name has "and" before it. A name that is said twice, or an angle
that is given for one of several, is refused with the sentence to write. What cannot be settled does not hold.

## G23. How rounded edges meet at a corner

Recommended, and "Build it this way":

- Two edges at a corner run into each other. That is one shape, whichever way it is made, and in one step or two.
- Three edges at a corner leave an eighth of a ball, if they are named in one step, with one radius.
- `the lid's top edges` are all those round its top, and at a corner that was rounded before, the rounding goes on round it.
- Three that are rounded in separate steps, or by different radii, are refused, since how they meet is not settled.
- The tool says how many edges it rounded.

*Changed while building:* it was also recommended that an edge named alone, which ends at a rounded corner, be refused.
That and the first rule cannot both hold. "The top front edge, then the top left one" and "the upright edges, then the top front one" are the same shape on its
side, so nothing tells the two apart. As built, a rounding rounds **the edges that are named and no others**. So both are made, the edge
stops at the rounded corner in a crease, and the tool says so, with what to write to go on round.

*Kept:* "These are reasonable for a set of default edge combinations for simple constructions like boxes and we can leave those there."

*Built so, open to correction:*

- Several edges are written `the lid's top front, top left and left front edges`, and all those round two sides `the lid's top and bottom edges`.
- Refused, as each can be read in two ways: `top front edges`, `top and front edge`, and `top and left front edges`, which names a side and an edge.
- Going round a corner takes a radius no larger than the corner's.
- At a corner that is not that of a box, nor of a hollow like one, such as the foot of a post on a plate, two roundings are refused unless the
  post's upright edge was rounded first.

## G24. Complex shapes are made from a complete set of primitives

"For more complex shapes we need a complete set of parametric 3D construction primitives that can be combined to define complex 3D shapes.
Then this question of blending edges at corners becomes more general, e.g. using tangential splines."

*Read as:* the rules of G23 stay as the defaults for boxes. A blend in general is a surface that the author can shape, and they are cases of it.
What there is, and what could be added in which order, is proposed in [construction.md](construction.md). None of that is settled.

## G25. The mug first, then outlines pushed and spun

"Start with the mug", to "Shall I write the mug example first, then build outlines that are pushed and spun?"

*Written:* [mug.3d](../examples/mug.3d), which needs something from each step of [construction.md](construction.md), and two smaller ones that need only the first, as the prototype
cannot read a file in which it does not know a line: [tumbler.3d](../examples/tumbler.3d), spun, and [wall-hook.3d](../examples/wall-hook.3d), pushed.

*Built so, open to correction:*

- Lines stand one beneath the other, each with a name, and each starts where the one before it ends. A line's name is the name of its side.
- A line goes the ways that it names and no other, so `an arc, 4 mm in` ends level with where it starts. Elsewhere, what is not said is open. Here that would
  make two words of most lines three. How far can be left out.
- `25 mm down and to the front` is refused, as the 25 mm can be meant for the whole line. `to the front and 25 mm down` is read. Both were refused at first, until the second was written in
  [reference.md](reference.md) without a thought.
- An arc is its end and the way it goes at one end: `tangent to foot`, `starting up`, `ending in`. Of `tangent to A and B` the second is tested. There is no way to give a radius.
- `out` and `in` for what is spun, and for no other.
- An outline that starts on the axis ends on it, and any other ends where it starts. Neither is written.
- A corner with no angle, where a line turns right back, is refused: nothing is left of it there, and the two engines did not agree on one.

*In the mug, not built, and least certain:*

- `hollow out the body from its brim, leaving 4 mm`; `a circle, 12 mm across, carried along grip`; `line grip:` with its own lines beneath it.
- `round` is an arc, `bevel` a straight line and `blend` a parabola ([model.md, 3.2](model.md#32-what-takes-the-place-of-an-edge)).
