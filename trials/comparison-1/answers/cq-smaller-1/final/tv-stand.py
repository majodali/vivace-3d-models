import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build():
    width, depth, height = 1500, 400, 450
    top_t, side_t = 25, 25
    shelf_t, shelf_d, shelf_z = 18, 360, 120
    div_t = 18

    shelf_y = (depth - shelf_d) / 2          # shelf placed centrally in depth
    top_z = height - top_t
    divider_z = shelf_z + shelf_t

    return {
        "top board": box(0, 0, top_z, width, depth, top_t),
        "left side": box(0, 0, 0, side_t, depth, top_z),
        "right side": box(width - side_t, 0, 0, side_t, depth, top_z),
        "shelf": box(side_t, shelf_y, shelf_z, width - 2 * side_t, shelf_d, shelf_t),
        "divider": box((width - div_t) / 2, shelf_y, divider_z, div_t, shelf_d, top_z - divider_z),
    }
