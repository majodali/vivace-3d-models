import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(panel_width=500, panel_height=1700, angle_1=0, angle_2=0, angle_3=0):
    w, h, t = panel_width, panel_height, 30
    low = 50

    def panel(i):
        x = 60 + i * w
        solid = box(x, 0, low, w, t, h)
        return solid.cut(box(x + (w - 260) / 2, 0, low + h - 200 - 400, 260, t, 400))

    def turn(part, x, y, angle):
        return part.rotate((x, y, 0), (x, y, 1), angle)

    # each hinge turns what is beyond it; the outermost hinge is applied first
    def first(part):
        return turn(part, 60, 0, -angle_1)

    def second(part):
        return first(turn(part, 60 + w, t, angle_2))

    def third(part):
        return second(turn(part, 60 + 2 * w, 0, -angle_3))

    knob = cq.Workplane("XY").sphere(20).translate((60 + 3 * w + 20, t / 2, low + h / 2))
    return {
        "post": box(0, 0, 0, 60, 60, 1800),
        "panel 1": first(panel(0)),
        "panel 2": second(panel(1)),
        "panel 3": third(panel(2)),
        "knob": third(knob),
    }
