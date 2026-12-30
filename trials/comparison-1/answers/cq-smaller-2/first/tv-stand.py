import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build():
    width = 1500
    depth = 400
    height = 450
    top_t = 25
    side_t = 25
    shelf_t = 18
    shelf_d = 360
    shelf_under = 120
    div_t = 18

    parts = {}
    parts["top board"] = box(0, 0, height - top_t, width, depth, top_t)
    side_h = height - top_t
    parts["left side"] = box(0, 0, 0, side_t, depth, side_h)
    parts["right side"] = box(width - side_t, 0, 0, side_t, depth, side_h)
    parts["shelf"] = box(side_t, 0, shelf_under, width - 2 * side_t, shelf_d, shelf_t)
    div_z = shelf_under + shelf_t
    div_x = (width - div_t) / 2
    parts["divider"] = box(div_x, 0, div_z, div_t, shelf_d, (height - top_t) - div_z)
    return parts
