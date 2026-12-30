"""A tool box with a hand hole in each end, a hinged lid, and a tray of compartments inside."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=480, compartments=4, lid_angle=0):
    depth, height, wall = 240, 200, 12
    body = box(0, 0, 0, length, depth, height).cut(
        box(wall, wall, wall, length - 2 * wall, depth - 2 * wall, height))
    # hand holes through the middle of each end wall, upper edge 90 below the top
    hole_y, hole_z = (depth - 100) / 2, height - 90 - 30
    body = body.cut(box(-1, hole_y, hole_z, wall + 2, 100, 30))
    body = body.cut(box(length - wall - 1, hole_y, hole_z, wall + 2, 100, 30))

    lid = box(0, 0, height, length, depth, wall)
    lid = lid.rotate((0, depth, height), (1, depth, height), -lid_angle)

    gap, cell_wall = 1, 6
    x0, x1 = wall + gap, length - wall - gap
    y0, y1 = wall + gap, depth - wall - gap
    floor = (height - 5) - 60
    tray = box(x0, y0, floor, x1 - x0, y1 - y0, 60)
    cell_w = (x1 - x0 - 2 * cell_wall - (compartments - 1) * cell_wall) / compartments
    for i in range(compartments):
        cx = x0 + cell_wall + i * (cell_w + cell_wall)
        tray = tray.cut(box(cx, y0 + cell_wall, floor + cell_wall, cell_w, y1 - y0 - 2 * cell_wall, 60))

    front = box(wall, wall, floor - 15, length - 2 * wall, 10, 15)
    back = box(wall, depth - wall - 10, floor - 15, length - 2 * wall, 10, 15)
    return {"body": body, "lid": lid, "tray": tray, "front runner": front, "back runner": back}
