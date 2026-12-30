"""A folding screen: a post and three panels hinged in a row."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(panel_width=500, panel_height=1700, angle_1=0, angle_2=0, angle_3=0):
    post_side, thick, lift = 60, 30, 50
    w, h = panel_width, panel_height

    def panel(n):
        x = post_side + (n - 1) * w
        solid = box(x, 0, lift, w, thick, h)
        window = box(x + (w - 260) / 2, 0, lift + h - 200 - 400, 260, thick, 400)
        return solid.cut(window)

    knob = cq.Workplane("XY").sphere(20).translate(
        (post_side + 3 * w + 20, thick / 2, lift + h / 2))

    def turned(part, x, y, angle):
        return part.rotate((x, y, 0), (x, y, 1), angle)

    # each hinge is turned where it is at 0, the outermost first
    def first(part):
        return turned(part, post_side, 0, -angle_1)

    def second(part):
        return first(turned(part, post_side + w, thick, angle_2))

    def third(part):
        return second(turned(part, post_side + 2 * w, 0, -angle_3))

    return {
        "post": box(0, 0, 0, post_side, post_side, 1800),
        "panel 1": first(panel(1)),
        "panel 2": second(panel(2)),
        "panel 3": third(panel(3)),
        "knob": third(knob),
    }
