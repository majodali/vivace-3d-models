import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    if min(wide, deep, high) <= 0:
        raise ValueError(f"box with no size: {wide} x {deep} x {high}")
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))



def build():
    width, depth, height, top, side = 1500, 400, 450, 25, 25
    board, shelf_deep, under = 18, 360, 120
    # Not given: the shelf is flush with the front (leaving room for cables behind),
    # and the divider is in the middle.
    low = height - top
    return {
        "top board": box(0, 0, low, width, depth, top),
        "left side": box(0, 0, 0, side, depth, low),
        "right side": box(width - side, 0, 0, side, depth, low),
        "shelf": box(side, 0, under, width - 2 * side, shelf_deep, board),
        "divider": box((width - board) / 2, 0, under + board, board, shelf_deep, low - under - board),
    }
