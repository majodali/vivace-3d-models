# Charter

> Purpose and scope follow the maintainer's answers of 2026-12-30
> ([decisions.md](decisions.md), G1 to G12). The requirements in §3 are proposed.

## 1. Purpose

A formal, rule-based language for objects in space, at any scale: what
they are made of, what shape they have, where they are, how they may
move, and what must be true of them.

People and agents use it to say these things, and tools use what is said:
to check it, work out what was left to be worked out, measure it, draw
it, and hand it on.

It is a basis for others more than an end in itself. Five uses pull on it:

| Use | What it needs from here | What is done elsewhere |
|---|---|---|
| **Made objects, CAD/CAM** | Exact shapes, dimensions, manufacturing allowances, exchange files | Workflows, toolpath calculation |
| **Buildings and outdoor places** | Spaces, openings, clearances, ground from surveys, things repeated along a line | Structural and energy analysis, planting plans |
| **Physics** | Shape, position, material, mass, joints | Forces, time, simulation (a project of its own) |
| **Scenes** for images, animation and interaction | Arrangement, appearance, lights, viewpoints | Rendering, animation, interaction |
| **Things that are not solid** | Paths, trajectories, field lines, boundaries, zones | What produces them |

Made objects lead (G1). The others are kept in mind so that nothing done
here prevents them, and are added over time.

## 2. Scope

**In:**

- Points, lines, surfaces and volumes, exact, solid or not.
- Construction: joining, keeping what is common, cutting, rounding;
  shapes pushed, spun and swept from outlines.
- Placement by relations. Explicit positions where they are wanted.
- Working out what is left open, with a solver that starts small and grows
  when a use needs it.
- Joints, and poses.
- Measuring: distance, length, area, volume, mass and its middle, where
  things meet, tangent lines and surfaces.
- Models made from other models, such as a cutaway or a cut list, with
  what each keeps.
- A standard viewer, enough to see whether a model is right.

**Out:** choosing how a thing is best *shown* to someone, which is
[vivace-visualization](https://github.com/majodali/vivace-visualization)'s;
forces, time and simulation; toolpaths; rendering of any sophistication.
What these produce can still be represented here, as a path or a pose.

## 3. Requirements (proposed)

| # | Requirement | Shown by |
|---|---|---|
| R1 | Someone who has not seen the notation can say what a described thing is, how big it is and where its parts are | A reading trial on each example |
| R2 | One small core serves every use in §1. A wall or a bracket is a word defined over it, not an addition to it | The same core in every example |
| R3 | Position and size are stated by relations between named places. Coordinates are possible and never required | Keepsake box; Garden fence uses both |
| R4 | A relation does not imply an order. What is written first makes no difference, except in the steps of a construction | Bookshelf |
| R5 | What cannot be worked out is reported as open, and what has several answers as undecided, naming them. Neither is settled in silence | Desk lamp |
| R6 | Shapes are exact in the model. Where an engine approximates, the result says so | Shelf bracket |
| R7 | A model does not depend on an engine. This is tested by running examples on two | [by-hand/engines.test.ts](../by-hand/engines.test.ts) |
| R8 | Every length and angle has a unit, and a result does not depend on scale or on distance from an origin | Water molecule; Garden fence |
| R9 | Things that take up space are told apart from things that do not | Bar magnet; Reading corner |
| R10 | A result says what it rests on: worked out exactly, worked out within a stated error, or tried at so many positions | Keepsake box, "at every lid angle" |
| R11 | A failure is written in the author's terms: the model's own names, and what would repair it where that is known | Bookshelf with 8 shelves |
| R12 | Shapes can come from a file or a formula, with named places given to them here | Garden fence; Bar magnet |
| R13 | A model can be used in another, changed only in the sizes it offers | Reading corner |
| R14 | Making one model from another says what is kept, and what is left out and why | Taken apart |

## 4. Approach

1. Specification and examples, with no reader. Every number in an example
   is checked by building it by hand ([by-hand/](../by-hand/)).
2. Trials with agents: whether the notation is read one way.
3. A prototype in TypeScript, one example at a time, from text to checks
   to a view that can be turned round.
4. A comparison: whether agents build more accurately with this than with
   [CadQuery](https://github.com/CadQuery/cadquery). *Proposed here, after the
   first slice of step 3;* G12 has it before. A model that nothing can run cannot
   be marked.

Taken from Vivace's practice: a concept enters the core when an example
needs it and stays when a second uses it; a text with two readings is
refused; an answer from a solver is checked; decisions on goals, meaning
and notation are the maintainer's and are logged.
