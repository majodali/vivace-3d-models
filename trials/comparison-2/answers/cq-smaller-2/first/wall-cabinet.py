"""A wall cabinet with shelves, and two doors on the front, each with a handle."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=800, shelves=2, left_angle=0, right_angle=0):
    depth, height, wall = 300, 700, 16
    door_t, gap, inset = 18, 3, 2

    # hollow, open at the front
    body = box(0, 0, 0, width, depth, height).cut(
        box(wall, -1, wall, width - 2 * wall, depth - wall + 1, height - 2 * wall))
    parts = {"body": body}

    # shelves between the sides, from 20 short of the front to the back wall
    inside = height - 2 * wall
    gap_up = (inside - shelves * wall) / (shelves + 1)
    for k in range(1, shelves + 1):
        z = wall + k * gap_up + (k - 1) * wall
        shelf = box(wall, 20, z, width - 2 * wall, depth - wall - 20, wall)
        # a 40 by 40 square out of the back right corner, right through
        shelf = shelf.cut(box(width - wall - 40, depth - wall - 40, z - 1, 40, 42, wall + 2))
        parts[f"shelf {k}"] = shelf

    # two doors, each 2 short of the top, bottom and outer sides, with a gap of 3 between
    door_w = (width - 2 * inset - gap) / 2
    door_z, door_h = inset, height - 2 * inset
    hx, hy, hz = 12, 30, 120     # handle: 12 wide, 30 front to back, 120 high
    hand_z = door_z + 60          # its lower end is 60 above the door's lower edge

    # left door, hinged on the left edge of its back face, opening toward the front
    lx0 = inset
    lx1 = lx0 + door_w
    left_door = box(lx0, -door_t, door_z, door_w, door_t, door_h)
    left_handle = box(lx1 - 40 - hx, -door_t - hy, hand_z, hx, hy, hz)

    # right door, hinged on the right edge of its back face, opening toward the front
    rx1 = width - inset
    rx0 = rx1 - door_w
    right_door = box(rx0, -door_t, door_z, door_w, door_t, door_h)
    right_handle = box(rx0 + 40, -door_t - hy, hand_z, hx, hy, hz)

    def turn(part, x, y, degrees):
        return part.rotate((x, y, 0), (x, y, 1), degrees)

    parts["left door"] = turn(left_door, lx0, 0, -left_angle)
    parts["left handle"] = turn(left_handle, lx0, 0, -left_angle)
    parts["right door"] = turn(right_door, rx1, 0, right_angle)
    parts["right handle"] = turn(right_handle, rx1, 0, right_angle)
    return parts
