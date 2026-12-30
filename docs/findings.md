# Findings

What the work has taught, with the evidence. Newest last.

## F1. An engine of flat facets is not enough on its own

[Manifold](https://github.com/elalish/manifold) makes round things out of flat faces. A
plate with a 10 mm hole, and the gap between two 20 mm balls:

| | By hand | OpenCascade | Manifold, 32 sides | 128 sides |
|---|---|---|---|---|
| Volume, mm³ | 31214.60 | 31214.60 | 31219.64 | 31214.92 |
| Gap, mm | 3.2164 | 3.2164 | 3.4464 | 3.2285 |

A pin that exactly fits a hole overlaps it by 0.47 mm³ when the facets of the two are
half a step apart. OpenCascade is right here, and writes a hole to a STEP file as a
cylinder. Manifold is the faster, and is kept for quick checks (G4). Pinned in
[engines.test.ts](../by-hand/engines.test.ts).

## F2. Far from the origin, an engine can be wrong and say nothing

Two 1 mm cubes that overlap by half: Manifold gives the right answer 4 km from the
origin. At 10 km it gives no overlap, and no error. So each model has its own space and
is measured there (G11), and an important check uses a second engine.

## F3. Numbers written from the text alone are not to be trusted

The first sketch of the keepsake box said it was 98 mm high: body and lid. Built by hand
it is **101.5 mm**. The knob is taller than the lid is thick, and stands 3.5 mm above it.
This is why every number in an example is checked by building it.

## F4. Relations often have more than one answer

Four bars in a loop (90, 40, 100 and 80 mm) with the crank at 60° close in two ways. The
lamp reaches its reading place with its elbow high or low, both within its joints' limits.
A belt goes tightly round two pulleys crossed or uncrossed. None is a special case. So "is
there another answer?" has to be asked every time, and a solver that returns the first
one it finds is not enough.

## F5. The first examples need less solver than expected

With the way each part faces settled, the relations of seven of the ten examples are linear
in position and size, in three separate directions, at least until a joint turns. That can
be solved exactly, in fractions, with nothing lost to rounding. The lamp's pose, the belt's
length and the molecule's angle need more.

## F6. A new reader can read the notation, and finds what its author cannot

[Reading trial 1](../trials/reading-1/results.md): 61 of 62 answers right. The gain was in
the lines with two readings, of which one gave a different size (the belt) and one showed a
transformation that had no meaning for most models (`Pull apart`).

## F7. A joint's limits can let parts collide, and nobody asked

Folded up, the lamp's shade goes into its base, inside the limits stated for its joints. The
example does not claim otherwise, and it was found only by trying. So the tool says where it
looked for overlaps, and where it did not ([model.md, section 6](model.md#6-joints-and-poses)).
