# Construction: what there is, and what could be added

> A proposal (G24). Of the order in section 5, step 1 is built, and the mug is written (G25). What is not built is not settled, and the words are only to show what is meant.

## 1. What there is

| | Read by the prototype | In the model or an example, not read yet |
|---|---|---|
| **Whole shapes** | Box, cylinder, ball | Cone, plane, a shape from a file |
| **From an outline** | Pushed along one of the three directions, or spun all round an axis | A circle carried along a line |
| **Lines** | In an outline: straight, and arcs, tangent or at an angle | In space: lines end to end, straight, along or between places, drawn tight round two pulleys, from a file |
| **Combined** | `start with`, `add`, `keep within`, `cut` | `cut`, with everything on one side of a plane |
| **Done to it** | `round`, on straight edges of boxes | `hollow out`, `blend`, `round` on a rim |
| **Placed** | Along the three directions, and turned by a hinge. Repeated by a count or a list of words | At an angle. Along a line. Repeated along a line |

When this was first written, all that was read started from a finished solid, and what stands beneath one was missing: points, lines, outlines and surfaces that an author
can shape. That was the gap, more than any one shape. Outlines are there now.

## 2. What could be added

Each level is made from the one before it.

| Level | Primitives | Gives |
|---|---|---|
| **Lines** | Straight, arc, circle, ellipse, coil, spline. Joined end to end, with a corner or tangent | Paths, rails, the sides of outlines |
| **Outlines**: flat and closed | From lines. Rectangle, circle, polygon, slot, text. Combined, grown or shrunk, their corners rounded | What the next level starts from |
| **Solids from outlines** | **Pushed**, straight, tapering or twisted. **Spun**, all round or in part. **Carried** along a path. **Drawn over** two outlines or more | Cone, ring, wedge, plate, pipe, handle, thread, bottle, hull |
| **Surfaces** | A patch between lines, or given by its points. Joined with others into a skin, and that closed or thickened | Whatever the level above cannot make |
| **Done to a solid** | Round, bevel, **blend**, hollow out, lean a side, grow or shrink, split | Finishing, and what casting and printing need |
| **Placed and repeated** | At any angle, mirrored, repeated round an axis or along a path | |
| **From elsewhere** | STEP, meshes, ground | |

This is complete in one sense: whatever a STEP file can hold as a solid can be made from it, as splines and patches come to that. It leaves out what is sculpted like
clay, and what is given by a formula at every point of space, such as a lattice.

## 3. Blending, in general

A blend is a strip that replaces an edge. It is settled by three things:

- **where it leaves each side**: a radius, or a distance on each side, the same all along or not;
- **what it is cut across**: an arc, a straight line, which is a bevel, or a spline;
- **how it meets the sides**: at an angle, tangent, or with the same curvature.

A corner is then a patch, whose sides are the ends of the strips. How far back from the corner each strip ends is the author's to say. So three edges with
different radii, which are refused now, can be said. The rules for boxes (G23) are the case where the strip is an arc and
the patch is part of a ball, or has no size.

## 4. What stands in the way

1. **"Tangent" does not settle a shape.** Three edges rounded by 5, 3 and 8 mm and stopped 12 mm short of a corner were joined by a surface tangent to all of
   them. OpenCascade gave one that comes to 4.72 mm from the sharp corner and one that comes to 6.94 mm, by a change of a setting, and both are tangent within
   0.02° ([findings.md, F24](findings.md)). *Recommended rule:* **a primitive is let in only with a definition that needs no engine**, as
   a cylinder has. For a patch, that is a formula for the points of its spline. The engine takes such a surface as it is.
2. **Sides need names.** `the edge where the foot's top meets the upright's front` works because a box has a top and a front. *Recommended rule:* each primitive says
   what its sides are called: the start, the end, and one for each line of its outline, by that line's name. So an edge is still said in words when a size changes,
   which picking edges by number, as in many CAD programs, does not survive.
3. **The solver is for distances along three directions.** Angles, tangents and lengths of arcs are not of that kind. *Recommended:* first only what can be worked out one
   after the other, such as an arc tangent to the line before it. Relations inside an outline that go both ways wait for the larger solver.
4. **The second opinion gets weaker.** Manifold pushes and spins outlines itself. What is carried along a path, drawn over or patched has to be cut into flat faces by our own
   code, and agrees to about one part in a thousand.
5. **No example needs a spline.** The work has been led by examples. Without one, the words for the upper levels would be guesses.

## 5. An order

| | What | What it opens |
|---|---|---|
| 1 | Outlines of straight lines and arcs, **pushed** and **spun**. **Done**: [tumbler.3d](../examples/tumbler.3d), [wall-hook.3d](../examples/wall-hook.3d) | Cone, wedge, ring, polygon, slot, channel. Most made parts |
| 2 | Any angle, mirror, bevel, hollow out, repeat round an axis. Rounding of any edge between flat, cylindrical and spun sides | Housings, wheels, flanges |
| 3 | Paths, and an outline **carried** along one. Outlines **drawn over**, straight between | Pipes, handles, threads, ducts |
| 4 | Splines: as lines, then drawn over smoothly, then patches and **blends** | Handles that flow into a body, grips, hulls |

The example that leads is the **[mug](../examples/mug.3d)**: its body spun and hollowed out, its handle carried along a line and blended into the body. It needs something from
each step. Its volume is worked out by hand, the blend too, now that a blend is defined ([model.md, 3.2](model.md#32-what-takes-the-place-of-an-edge)).

## 6. What the mug showed

- **No spline is needed for it.** A blend from a pipe to a wall is a parabola at each angle round the pipe. So step 4 can begin with blends of that kind, and splines that an author shapes wait for
  an example that needs them, such as a grip or a hull.
- **`hollow out` can be drawn.** The Tumbler is the mug's body with its hollow in the outline, seven lines in place of four. What `hollow out` adds is that the walls stay as thick when the outside
  changes, and that it works on a body that is not from one outline.
- **The handle has to go into the wall**, by 2 mm here, as the end of a pipe is flat and the wall is round. An author has to think of that. A way to say "up to the wall" would be better.
- **Sides have names now**, one for each line, as recommended in section 4. `the edge where the wall meets the foot` can come with step 2.
