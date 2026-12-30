# Writing the models in CadQuery

Each thing is one Python file, such as `final/rack.py`, using CadQuery 2.8. It has a function
`build`. Its arguments are the sizes that can be changed, with the values given as defaults,
and with `_` for a space. It returns a dictionary, from the name of each part to its solid.
Inside, use anything CadQuery has.

**Axes:** x goes to the right, as seen by someone who stands in front of the thing and looks at its
front. y goes from the front to the back. z goes up. Where the whole thing is does not matter.

## An example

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

## Running it

`./show final/rack.py` prints how big each part is and where. `./show final/rack.py shelves=6 width=800`
does so with those sizes changed. `./python FILE.py` runs any Python of your own, with CadQuery there.
