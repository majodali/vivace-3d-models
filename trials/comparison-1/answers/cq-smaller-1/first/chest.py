import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=900, depth=450, height=1000, drawers=4):
    side_t, board_t, back_t, front_t = 18, 18, 8, 18
    bottom_board_z = 70          # underside of the bottom board
    drawer_inset = 2             # drawer fronts short of the sides at each end
    drawer_gap = 4
    top_gap = 4                  # highest drawer top below the top of the chest

    body_y = front_t             # sides and boards start behind the drawer fronts
    body_d = depth - front_t     # ... and run to the back
    inner_w = width - 2 * side_t

    top_z = height - board_t     # top board's underside
    drawer_top = height - top_gap
    drawer_h = (drawer_top - bottom_board_z - (drawers - 1) * drawer_gap) / drawers

    parts = {
        "left side": box(0, body_y, 0, side_t, body_d, height),
        "right side": box(width - side_t, body_y, 0, side_t, body_d, height),
        "top board": box(side_t, body_y, height - board_t, inner_w, body_d, board_t),
        "bottom board": box(side_t, body_y, bottom_board_z, inner_w, body_d, board_t),
        "back panel": box(side_t, depth - back_t, bottom_board_z + board_t,
                          inner_w, back_t, top_z - (bottom_board_z + board_t)),
    }
    for n in range(1, drawers + 1):
        z = bottom_board_z + (n - 1) * (drawer_h + drawer_gap)
        parts[f"drawer front {n}"] = box(drawer_inset, 0, z,
                                         width - 2 * drawer_inset, front_t, drawer_h)
    return parts
