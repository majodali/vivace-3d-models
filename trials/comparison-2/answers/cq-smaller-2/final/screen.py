"""A folding screen: a post, and three panels hinged in a row, each with a window and the last with a knob."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def turn(part, x, y, degrees):
    """Turn a part about a vertical axis through (x, y)."""
    return part.rotate((x, y, 0), (x, y, 1), degrees)


def build(panel_width=500, panel_height=1700, angle_1=0, angle_2=0, angle_3=0):
    post_w, post_d, post_h = 60, 60, 1800
    thick, under, win_w, win_h = 30, 50, 260, 400
    W, H = panel_width, panel_height

    post = box(0, 0, 0, post_w, post_d, post_h)

    def panel(x0):
        p = box(x0, 0, under, W, thick, H)
        return p.cut(box(x0 + (W - win_w) / 2, -1, under + H - 200 - win_h,
                         win_w, thick + 2, win_h))

    # rest positions: panel 1 at x = 60, panel 2 at 60 + W, panel 3 at 60 + 2W
    p1 = panel(post_w)
    p2 = panel(post_w + W)
    p3 = panel(post_w + 2 * W)
    # knob: 40 across, touching the middle of the right side of panel 3
    knob = cq.Workplane("XY").sphere(20).translate((post_w + 3 * W + 20, thick / 2, under + H / 2))

    # hinges, each at rest: panel 1 at its front-left edge, panel 2 at its back-left edge,
    # panel 3 at its front-left edge. Each panel is turned in the frame of the one it is hinged to.
    h1 = (post_w, 0)
    h2 = (post_w + W, thick)
    h3 = (post_w + 2 * W, 0)

    def chain3(part):
        part = turn(part, h3[0], h3[1], -angle_3)   # right side toward the front
        part = turn(part, h2[0], h2[1], angle_2)    # right side toward the back
        return turn(part, h1[0], h1[1], -angle_1)   # right side toward the front

    def chain2(part):
        part = turn(part, h2[0], h2[1], angle_2)
        return turn(part, h1[0], h1[1], -angle_1)

    return {
        "post": post,
        "panel 1": turn(p1, h1[0], h1[1], -angle_1),
        "panel 2": chain2(p2),
        "panel 3": chain3(p3),
        "knob": chain3(knob),
    }
