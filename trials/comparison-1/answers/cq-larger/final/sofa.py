import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    if min(wide, deep, high) <= 0:
        raise ValueError(f"box with no size: {wide} x {deep} x {high}")
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))



def build(width=2600, footrest_depth=700):
    deep, left_wide, right_wide, arm_high = 950, 200, 250, 620
    back_deep, back_high, seat_high = 220, 850, 430
    foot_wide, foot_high = 900, 430
    table_wide, table_deep, table_high = 400, 350, 500
    # Someone sitting faces the front, so their left is at the viewer's right (larger x).
    inside = width - left_wide - right_wide
    if inside <= 0:
        raise ValueError(f"width must be more than {left_wide + right_wide}, the two arms")
    if footrest_depth <= 0:
        raise ValueError("footrest depth must be more than 0")
    return {
        "left arm": box(width - left_wide, 0, 0, left_wide, deep, arm_high),
        "right arm": box(0, 0, 0, right_wide, deep, arm_high),
        "backrest": box(right_wide, deep - back_deep, 0, inside, back_deep, back_high),
        "seat": box(right_wide, 0, 0, inside, deep - back_deep, seat_high),
        "footrest": box(width - foot_wide, -footrest_depth, 0, foot_wide, footrest_depth, foot_high),
        "side table": box(-table_wide, deep - table_deep, 0, table_wide, table_deep, table_high),
    }
