# Writing the models in CadQuery

Each thing is one Python file, such as `final/rack.py`, using CadQuery 2.8. It has a function
`build`. Its arguments are the sizes that can be changed and the angles, by the names given, with `_` for a space.
Sizes have the values given as defaults, and angles, in degrees, have 0. It returns a dictionary, from the name of
each part to its solid. Inside, use anything CadQuery has.

**Axes:** x goes to the right, as seen by someone who stands in front of the thing and looks at its
front. y goes from the front to the back. z goes up. Where the whole thing is does not matter.

## Two examples

Boards between two sides, evenly spaced. The sides are 18 thick and 200 deep, and the shelves are
18 thick. The lowest shelf is level with the bottoms of the sides, and the highest with their tops.

```python
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=600, height=1000, shelves=4):
    board, depth = 18, 200
    gap = (height - shelves * board) / (shelves - 1)
    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
    }
    for n in range(1, shelves + 1):
        z = (n - 1) * (gap + board)
        parts[f"shelf {n}"] = box(board, 0, z, width - 2 * board, depth, board)
    return parts
```

A tin, 100 by 60 by 40, open at the top, with walls 2 thick. Its lid is hinged along the top back edge,
and opens from 0 to 120 with its front going up. A bead, 6 across, touches the middle of the lid's
front and goes with it.

```python
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(opening=0):
    body = box(0, 0, 0, 100, 60, 40).cut(box(2, 2, 2, 96, 56, 38))
    lid = box(0, 0, 40, 100, 60, 2)
    bead = cq.Workplane("XY").sphere(3).translate((50, -3, 41))

    def opened(part):
        return part.rotate((0, 60, 40), (1, 60, 40), -opening)

    return {"body": body, "lid": opened(lid), "bead": opened(bead)}
```

## Running it

`./show final/rack.py` prints how big the box round each part is and where, and the part's volume.
`./show final/rack.py shelves=6 width=800` does so with those sizes changed, and `./show final/tin.py opening=45`
with something turned. `./python FILE.py` runs any Python of your own, with CadQuery there.
