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
