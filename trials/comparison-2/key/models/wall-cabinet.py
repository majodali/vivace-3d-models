import cadquery as cq


def build(width=800, shelves=2, left_angle=0, right_angle=0):
    half = width / 2
    body = cq.Workplane("XZ", origin=(0, 0, 350)).rect(width, 700).extrude(-300)
    body = body.faces("<Y").shell(-16)
    parts = {"body": body}
    pitch = (700 - 16) / (shelves + 1)
    for n in range(1, shelves + 1):
        top = n * pitch + 16
        shelf = cq.Workplane("XY", origin=(0, 0, top)).moveTo(16 - half, 20).lineTo(half - 16, 20).lineTo(half - 16, 244).hLine(-40).vLine(40).lineTo(16 - half, 284).close().extrude(-16)
        parts[f"shelf {n}"] = shelf
    # the left one, and the right one as it is in a mirror
    door = cq.Workplane("XZ").moveTo(2 - half, 2).lineTo(-1.5, 2).lineTo(-1.5, 698).lineTo(2 - half, 698).close().extrude(18)
    handle = cq.Workplane("XZ", origin=(0, -18, 0)).moveTo(-41.5, 62).hLine(-12).vLine(120).hLine(12).close().extrude(30)
    for side, turn, one in (("left", left_angle, 1), ("right", right_angle, -1)):
        for name, solid in (("door", door), ("handle", handle)):
            if one < 0:
                solid = solid.mirror("YZ")
            parts[f"{side} {name}"] = solid.rotate((one * (2 - half), 0, 0), (one * (2 - half), 0, 1), -one * turn)
    return parts
