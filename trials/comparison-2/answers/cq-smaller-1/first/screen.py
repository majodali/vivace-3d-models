"""A folding screen: a post, and three panels with windows that fold on vertical hinges."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def turn(part, hinge, degrees):
    """Turn a part about the vertical line through hinge, an (x, y) pair, counterclockwise seen from above."""
    x, y = hinge
    return part.rotate((x, y, 0), (x, y, 1), degrees)


def build(panel_width=500, panel_height=1700, angle_1=0, angle_2=0, angle_3=0):
    post_side, post_height, thick, floor_gap = 60, 1800, 30, 50
    x1 = post_side
    x2 = x1 + panel_width
    x3 = x2 + panel_width
    top = floor_gap + panel_height
    window_w, window_h = 260, 400
    window_low = top - 200 - window_h

    def panel(x):
        p = box(x, 0, floor_gap, panel_width, thick, panel_height)
        hole = box(x + (panel_width - window_w) / 2, -1, window_low, window_w, thick + 2, window_h)
        return p.cut(hole)

    post = box(0, 0, 0, post_side, post_side, post_height)
    panel1 = turn(panel(x1), (x1, 0), -angle_1)
    panel2 = turn(turn(panel(x2), (x2, thick), angle_2), (x1, 0), -angle_1)
    panel3 = turn(turn(turn(panel(x3), (x3, 0), -angle_3), (x2, thick), angle_2), (x1, 0), -angle_1)
    knob = cq.Workplane("XY").sphere(20).translate((x3 + panel_width + 20, thick / 2, (floor_gap + top) / 2))
    knob = turn(turn(turn(knob, (x3, 0), -angle_3), (x2, thick), angle_2), (x1, 0), -angle_1)
    return {"post": post, "panel 1": panel1, "panel 2": panel2, "panel 3": panel3, "knob": knob}
