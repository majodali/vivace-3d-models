import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=900, depth=450, height=1000, drawers=4):
    side_t = 18
    board_t = 18
    back_t = 8
    bottom_under = 70
    top_gap = 4
    gap = 4
    inset = 2
    front_t = 18
    side_d = depth - front_t
    inner_w = width - 2 * side_t

    parts = {}
    parts["left side"] = box(0, front_t, 0, side_t, side_d, height)
    parts["right side"] = box(width - side_t, front_t, 0, side_t, side_d, height)
    parts["top board"] = box(side_t, front_t, height - board_t, inner_w, side_d, board_t)
    parts["bottom board"] = box(side_t, front_t, bottom_under, inner_w, side_d, board_t)

    back_z = bottom_under + board_t
    back_h = (height - board_t) - back_z
    parts["back panel"] = box(side_t, depth - back_t, back_z, inner_w, back_t, back_h)

    span_bottom = bottom_under
    span_top = height - top_gap
    n = drawers
    dh = (span_top - span_bottom - gap * (n - 1)) / n
    for k in range(n):
        z = span_bottom + k * (dh + gap)
        parts[f"drawer front {k + 1}"] = box(inset, 0, z, width - 2 * inset, front_t, dh)
    return parts
