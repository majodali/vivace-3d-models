import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build():
    width, depth, height = 1000, 300, 1800
    side_t, shelf_t = 22, 22
    lowest_under = 80
    count = 5

    # Lowest shelf's underside to highest shelf's upper face, with equal clear spaces.
    gap = (height - lowest_under - count * shelf_t) / (count - 1)
    pitch = shelf_t + gap

    parts = {
        "left side": box(0, 0, 0, side_t, depth, height),
        "right side": box(width - side_t, 0, 0, side_t, depth, height),
    }
    for n in range(1, count + 1):
        z = lowest_under + (n - 1) * pitch
        parts[f"shelf {n}"] = box(side_t, 0, z, width - 2 * side_t, depth, shelf_t)
    return parts
