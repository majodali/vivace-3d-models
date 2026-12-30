import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=480, compartments=4, lid_angle=0):
    deep, high, wall = 240, 200, 12

    body = box(0, 0, 0, length, deep, high).cut(
        box(wall, wall, wall, length - 2 * wall, deep - 2 * wall, high - wall))
    hole_top = high - 90
    for x in (0, length - wall):
        body = body.cut(box(x, (deep - 100) / 2, hole_top - 30, wall, 100, 30))

    lid = box(0, 0, high, length, deep, 12).rotate((0, deep, high), (1, deep, high), -lid_angle)

    tw = 6
    clear = wall + 1
    tray_top = high - 5
    tray_low = tray_top - 60
    tray_wide = length - 2 * clear
    tray_deep = deep - 2 * clear
    tray = box(clear, clear, tray_low, tray_wide, tray_deep, 60)
    n = int(compartments)
    each = (tray_wide - (n + 1) * tw) / n
    if n < 1 or each <= 0:
        raise ValueError(f"{n} compartments do not fit in a box {length} long")
    for i in range(n):
        tray = tray.cut(box(clear + tw + i * (each + tw), clear + tw, tray_low + tw,
                            each, tray_deep - 2 * tw, 60 - tw))

    runner_z = tray_low - 15
    return {
        "body": body,
        "lid": lid,
        "tray": tray,
        "front runner": box(wall, wall, runner_z, length - 2 * wall, 10, 15),
        "back runner": box(wall, deep - wall - 10, runner_z, length - 2 * wall, 10, 15),
    }
