"""A wall cabinet with shelves and two doors."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=800, shelves=2, left_angle=0, right_angle=0):
    depth, height, wall, board = 300, 700, 16, 16
    count = int(shelves)

    body = box(0, 0, 0, width, depth, height)
    body = body.cut(box(wall, 0, wall, width - 2 * wall, depth - wall, height - 2 * wall))
    parts = {"body": body}

    space = (height - 2 * wall - count * board) / (count + 1)
    back = depth - wall
    for n in range(1, count + 1):
        z = wall + n * space + (n - 1) * board
        shelf = box(wall, 20, z, width - 2 * wall, back - 20, board)
        shelf = shelf.cut(box(width - wall - 40, back - 40, z, 40, 40, board))
        parts[f"shelf {n}"] = shelf

    door = (width - 2 * 2 - 3) / 2
    left = box(2, -18, 2, door, 18, height - 4)
    right = box(width - 2 - door, -18, 2, door, 18, height - 4)
    left_handle = box(2 + door - 40 - 12, -18 - 30, 2 + 60, 12, 30, 120)
    right_handle = box(width - 2 - door + 40, -18 - 30, 2 + 60, 12, 30, 120)

    def swung(part, x, angle):
        return part.rotate((x, 0, 0), (x, 0, 1), angle)

    parts["left door"] = swung(left, 2, -left_angle)
    parts["right door"] = swung(right, width - 2, right_angle)
    parts["left handle"] = swung(left_handle, 2, -left_angle)
    parts["right handle"] = swung(right_handle, width - 2, right_angle)
    return parts
