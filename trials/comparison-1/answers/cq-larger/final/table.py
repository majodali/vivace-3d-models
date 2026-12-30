import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    if min(wide, deep, high) <= 0:
        raise ValueError(f"box with no size: {wide} x {deep} x {high}")
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))



def build(length=1600, depth=800, height=740):
    top, leg, inset, rail, rail_high, set_back = 30, 70, 40, 20, 100, 10
    under = height - top
    if under < rail_high:
        raise ValueError(f"height must be at least {top + rail_high}, or the rails go into the floor")
    if min(length, depth) <= 2 * (inset + leg):
        raise ValueError(f"length and depth must be more than {2 * (inset + leg)}, or the legs meet")
    near = inset                    # outer face of the front and left legs
    far_x = length - inset - leg    # where the right legs start
    far_y = depth - inset - leg     # where the back legs start
    parts = {"table top": box(0, 0, under, length, depth, top)}
    for name, x, y in [("front left leg", near, near), ("front right leg", far_x, near),
                       ("back left leg", near, far_y), ("back right leg", far_x, far_y)]:
        parts[name] = box(x, y, 0, leg, leg, under)
    z = under - rail_high
    from_edge = inset + set_back
    between_x = far_x - (near + leg)
    between_y = far_y - (near + leg)
    parts["front rail"] = box(near + leg, from_edge, z, between_x, rail, rail_high)
    parts["back rail"] = box(near + leg, depth - from_edge - rail, z, between_x, rail, rail_high)
    parts["left rail"] = box(from_edge, near + leg, z, rail, between_y, rail_high)
    parts["right rail"] = box(length - from_edge - rail, near + leg, z, rail, between_y, rail_high)
    return parts
