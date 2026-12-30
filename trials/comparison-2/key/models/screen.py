import cadquery as cq


def build(panel_width=500, panel_height=1700, angle_1=0, angle_2=0, angle_3=0):
    # each panel is made with its hinge at 0, and is then set at the place where the last one ends
    def panel(front):
        y = 0 if front else -30
        blank = cq.Workplane("XY").box(panel_width, 30, panel_height, centered=False)
        window = cq.Workplane("XY").box(260, 30, 400, centered=False).translate((panel_width / 2 - 130, 0, panel_height - 600))
        return blank.cut(window).translate((0, y, 50))

    ball = cq.Workplane("XY").sphere(20).translate((panel_width + 20, 15, 50 + panel_height / 2))
    z = cq.Vector(0, 0, 1)
    at = cq.Location(cq.Vector(60, 0, 0)) * cq.Location(cq.Vector(0, 0, 0), z, -angle_1)
    first = at
    at = at * cq.Location(cq.Vector(panel_width, 30, 0)) * cq.Location(cq.Vector(0, 0, 0), z, angle_2)
    second = at
    at = at * cq.Location(cq.Vector(panel_width, -30, 0)) * cq.Location(cq.Vector(0, 0, 0), z, -angle_3)
    return {
        "post": cq.Workplane("XY").box(60, 60, 1800, centered=False),
        "panel 1": panel(True).val().moved(first), "panel 2": panel(False).val().moved(second), "panel 3": panel(True).val().moved(at),
        "knob": ball.val().moved(at),
    }
