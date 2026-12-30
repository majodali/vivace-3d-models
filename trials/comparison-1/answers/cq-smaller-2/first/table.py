import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=1600, depth=800, height=740):
    top_t = 30
    leg = 70
    inset = 40
    rail_t, rail_h = 20, 100
    rail_in = 10
    z_under = height - top_t

    parts = {}
    parts["table top"] = box(0, 0, z_under, length, depth, top_t)

    xl = inset
    xr = length - inset - leg
    yf = inset
    yb = depth - inset - leg
    parts["front left leg"] = box(xl, yf, 0, leg, leg, z_under)
    parts["front right leg"] = box(xr, yf, 0, leg, leg, z_under)
    parts["back left leg"] = box(xl, yb, 0, leg, leg, z_under)
    parts["back right leg"] = box(xr, yb, 0, leg, leg, z_under)

    rail_z = z_under - rail_h
    x_between = xl + leg
    w_between = xr - x_between
    parts["front rail"] = box(x_between, inset + rail_in, rail_z, w_between, rail_t, rail_h)
    parts["back rail"] = box(x_between, depth - inset - rail_in - rail_t, rail_z, w_between, rail_t, rail_h)
    y_between = yf + leg
    d_between = yb - y_between
    parts["left rail"] = box(inset + rail_in, y_between, rail_z, rail_t, d_between, rail_h)
    parts["right rail"] = box(length - inset - rail_in - rail_t, y_between, rail_z, rail_t, d_between, rail_h)
    return parts
