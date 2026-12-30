import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=1600, depth=800, height=740):
    top_t, leg, rail_t, rail_h = 30, 70, 20, 100
    inset = 40        # outer face of each leg, from the edge of the top
    rail_inset = 10   # outer face of each rail, further in than the legs
    z_top = height - top_t
    rail_z = z_top - rail_h
    leg_h = z_top
    span_x = length - 2 * (inset + leg)
    span_y = depth - 2 * (inset + leg)
    return {
        "table top": box(0, 0, z_top, length, depth, top_t),
        "front left leg": box(inset, inset, 0, leg, leg, leg_h),
        "front right leg": box(length - inset - leg, inset, 0, leg, leg, leg_h),
        "back left leg": box(inset, depth - inset - leg, 0, leg, leg, leg_h),
        "back right leg": box(length - inset - leg, depth - inset - leg, 0, leg, leg, leg_h),
        "front rail": box(inset + leg, inset + rail_inset, rail_z, span_x, rail_t, rail_h),
        "back rail": box(inset + leg, depth - inset - rail_inset - rail_t, rail_z, span_x, rail_t, rail_h),
        "left rail": box(inset + rail_inset, inset + leg, rail_z, rail_t, span_y, rail_h),
        "right rail": box(length - inset - rail_inset - rail_t, inset + leg, rail_z, rail_t, span_y, rail_h),
    }
