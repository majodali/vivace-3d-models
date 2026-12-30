"""A tool box with a hinged lid and a tray on two runners."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=480, compartments=4, lid_angle=0):
    depth, height, wall = 240, 200, 12
    count = int(compartments)

    body = box(0, 0, 0, length, depth, height)
    body = body.cut(box(wall, wall, wall, length - 2 * wall, depth - 2 * wall, height - wall))
    # hand holes: upper edge 90 below the top, through both end walls
    for x in (0, length - wall):
        body = body.cut(box(x, (depth - 100) / 2, height - 90 - 30, wall, 100, 30))

    lid = box(0, 0, height, length, depth, 12)
    lid = lid.rotate((0, depth, height), (1, depth, height), -lid_angle)

    # the tray, 1 clear of the walls, its upper face 5 below the top of the body
    t, tray_high = 6, 60
    left, front = wall + 1, wall + 1
    wide, deep = length - 2 * (wall + 1), depth - 2 * (wall + 1)
    bottom = height - 5 - tray_high
    tray = box(left, front, bottom, wide, deep, tray_high)
    each = (wide - (count + 1) * t) / count
    for n in range(count):
        x = left + t + n * (each + t)
        tray = tray.cut(box(x, front + t, bottom + t, each, deep - 2 * t, tray_high - t))

    def runner(y):
        return box(wall, y, bottom - 15, length - 2 * wall, 10, 15)

    return {
        "body": body,
        "lid": lid,
        "tray": tray,
        "front runner": runner(wall),
        "back runner": runner(depth - wall - 10),
    }
