import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=2600, footrest_depth=700):
    depth = 950                      # front of the arms to the back
    arm_h = 620
    left_arm_w, right_arm_w = 200, 250
    back_d, back_h = 220, 850
    seat_h = 430
    foot_w, foot_h = 900, 430
    side_w, side_d, side_h = 400, 350, 500

    # The sitter faces the front, so the sitter's left is the high-x end.
    inner_x0 = right_arm_w           # between the arms, measured from x = 0
    inner_x1 = width - left_arm_w

    return {
        "left arm": box(width - left_arm_w, 0, 0, left_arm_w, depth, arm_h),
        "right arm": box(0, 0, 0, right_arm_w, depth, arm_h),
        "backrest": box(inner_x0, depth - back_d, 0, inner_x1 - inner_x0, back_d, back_h),
        "seat": box(inner_x0, 0, 0, inner_x1 - inner_x0, depth - back_d, seat_h),
        "footrest": box(width - foot_w, -footrest_depth, 0, foot_w, footrest_depth, foot_h),
        "side table": box(-side_w, depth - side_d, 0, side_w, side_d, side_h),
    }
