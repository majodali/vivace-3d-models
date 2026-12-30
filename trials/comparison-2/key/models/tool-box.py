import cadquery as cq


def build(length=480, compartments=4, lid_angle=0):
    body = cq.Workplane("XY").box(length, 240, 200, centered=(True, True, False)).faces(">Z").shell(-12)
    # the hand holes go right through, from end to end: the inside is already hollow
    body = body.cut(cq.Workplane("YZ", origin=(-length, 0, 95)).rect(100, 30).extrude(2 * length))
    lid = cq.Workplane("XY", origin=(0, 0, 200)).box(length, 240, 12, centered=(True, True, False))
    lid = lid.rotate((0, 120, 200), (-1, 120, 200), lid_angle)

    wide, deep = length - 26, 214
    pocket = (wide - 6 * (compartments + 1)) / compartments
    tray = (cq.Workplane("XY", origin=(0, 0, 195)).rect(wide, deep).extrude(-60)
            .faces(">Z").workplane(centerOption="CenterOfBoundBox")
            .rarray(pocket + 6, 1, compartments, 1).rect(pocket, deep - 12).cutBlind(-54))
    runner = cq.Workplane("XY", origin=(0, 0, 120)).rect(length - 24, 10).extrude(15)
    return {"body": body, "lid": lid, "tray": tray, "front runner": runner.translate((0, -103, 0)), "back runner": runner.translate((0, 103, 0))}
