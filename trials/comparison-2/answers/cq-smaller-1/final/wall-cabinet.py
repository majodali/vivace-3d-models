"""A wall cabinet with shelves, a pipe hole in each shelf, and two doors that open toward you."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=800, shelves=2, left_angle=0, right_angle=0):
    depth, height, wall = 300, 700, 16
    body = box(0, 0, 0, width, depth, height).cut(
        box(wall, -1, wall, width - 2 * wall, depth - wall + 1, height - 2 * wall))
    gap = (height - 2 * wall - shelves * wall) / (shelves + 1)
    parts = {"body": body}
    for n in range(1, shelves + 1):
        z = wall + n * gap + (n - 1) * wall
        shelf = box(wall, 20, z, width - 2 * wall, depth - wall - 20, wall)
        pipe = box(width - wall - 40, depth - wall - 40, z - 1, 40, 40, wall + 2)
        parts[f"shelf {n}"] = shelf.cut(pipe)

    door_w = (width - 7) / 2
    left_door = box(2, -18, 2, door_w, 18, 696)
    right_door = box(width - 2 - door_w, -18, 2, door_w, 18, 696)
    left_handle = box(2 + door_w - 40 - 12, -48, 62, 12, 30, 120)
    right_handle = box(width - 2 - door_w + 40, -48, 62, 12, 30, 120)

    def swing(part, hinge_x, degrees):
        return part.rotate((hinge_x, 0, 0), (hinge_x, 0, 1), degrees)

    parts["left door"] = swing(left_door, 2, -left_angle)
    parts["left handle"] = swing(left_handle, 2, -left_angle)
    parts["right door"] = swing(right_door, width - 2, right_angle)
    parts["right handle"] = swing(right_handle, width - 2, right_angle)
    return parts
