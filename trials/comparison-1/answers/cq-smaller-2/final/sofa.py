import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=2600, footrest_depth=700):
    arm_h = 620
    arm_d = 950
    left_arm_w = 200
    right_arm_w = 250
    back_d = 220
    back_h = 850
    seat_h = 430
    foot_w = 900
    table_w, table_d, table_h = 400, 350, 500

    parts = {}
    # The sitter faces the front, so the sitter's left is at the high-x end.
    parts["right arm"] = box(0, 0, 0, right_arm_w, arm_d, arm_h)
    parts["left arm"] = box(width - left_arm_w, 0, 0, left_arm_w, arm_d, arm_h)
    inner_x = right_arm_w
    inner_w = width - left_arm_w - right_arm_w
    parts["backrest"] = box(inner_x, arm_d - back_d, 0, inner_w, back_d, back_h)
    parts["seat"] = box(inner_x, 0, 0, inner_w, arm_d - back_d, seat_h)
    parts["footrest"] = box(width - foot_w, -footrest_depth, 0, foot_w, footrest_depth, seat_h)
    parts["side table"] = box(-table_w, arm_d - table_d, 0, table_w, table_d, table_h)
    return parts
