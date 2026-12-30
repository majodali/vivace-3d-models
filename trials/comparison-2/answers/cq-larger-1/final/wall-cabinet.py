import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=800, shelves=2, left_angle=0, right_angle=0):
    deep, high, wall = 300, 700, 16
    n = int(shelves)

    parts = {
        "body": box(0, 0, 0, width, deep, high).cut(
            box(wall, 0, wall, width - 2 * wall, deep - wall, high - 2 * wall))
    }
    gap = (high - 2 * wall - n * 16) / (n + 1)
    back = deep - wall
    for i in range(1, n + 1):
        z = wall + i * gap + (i - 1) * 16
        shelf = box(wall, 20, z, width - 2 * wall, back - 20, 16)
        parts[f"shelf {i}"] = shelf.cut(box(width - wall - 40, back - 40, z, 40, 40, 16))

    dw = (width - 2 * 2 - 3) / 2
    lx, rx = 2, width - 2 - dw

    def left(part):
        return part.rotate((2, 0, 0), (2, 0, 1), -left_angle)

    def right(part):
        return part.rotate((width - 2, 0, 0), (width - 2, 0, 1), right_angle)

    parts["left door"] = left(box(lx, -18, 2, dw, 18, high - 4))
    parts["right door"] = right(box(rx, -18, 2, dw, 18, high - 4))
    parts["left handle"] = left(box(lx + dw - 40 - 12, -48, 62, 12, 30, 120))
    parts["right handle"] = right(box(rx + 40, -48, 62, 12, 30, 120))
    return parts
