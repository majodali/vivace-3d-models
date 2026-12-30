import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build():
    width = 1000
    depth = 300
    height = 1800
    side_t = 22
    shelf_t = 22
    under = 80
    shelves = 5

    gap = ((height - under) - shelves * shelf_t) / (shelves - 1)
    parts = {}
    parts["left side"] = box(0, 0, 0, side_t, depth, height)
    parts["right side"] = box(width - side_t, 0, 0, side_t, depth, height)
    for n in range(1, shelves + 1):
        z = under + (n - 1) * (shelf_t + gap)
        parts[f"shelf {n}"] = box(side_t, 0, z, width - 2 * side_t, depth, shelf_t)
    return parts
