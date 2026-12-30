"""A tool box with a lid, a tray of compartments inside it, and two runners under the tray."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=480, compartments=4, lid_angle=0):
    depth, high, wall = 240, 200, 12
    gap = 1      # clear space between the tray and the body's walls
    tray_h, t = 60, 6

    # hollow, open at the top
    body = box(0, 0, 0, length, depth, high).cut(
        box(wall, wall, wall, length - 2 * wall, depth - 2 * wall, high))
    # a hand hole through each end wall: 100 front to back, 30 high, upper edge 90 below the top
    hole_y, hole_z = (depth - 100) / 2, high - 90 - 30
    body = body.cut(box(-1, hole_y, hole_z, wall + 2, 100, 30))
    body = body.cut(box(length - wall - 1, hole_y, hole_z, wall + 2, 100, 30))

    # the lid lies on the top, hinged along the top back edge, front going up
    lid = box(0, 0, high, length, depth, wall)

    def opened(part):
        return part.rotate((0, depth, high), (1, depth, high), -lid_angle)

    # the tray: 5 below the top of the body, 1 clear of the walls, walls and floor 6 thick
    tx, ty = wall + gap, wall + gap
    tw, td = length - 2 * (wall + gap), depth - 2 * (wall + gap)
    z0 = high - 5 - tray_h
    tray = box(tx, ty, z0, tw, td, tray_h).cut(
        box(tx + t, ty + t, z0 + t, tw - 2 * t, td - 2 * t, tray_h))
    cw = (tw - 2 * t - (compartments - 1) * t) / compartments
    for i in range(1, compartments):
        x = tx + t + i * cw + (i - 1) * t
        tray = tray.union(box(x, ty + t, z0 + t, t, td - 2 * t, tray_h - t))

    # runners against the inside of the front and back walls, under the tray
    run_w = length - 2 * wall
    parts = {
        "body": body,
        "lid": opened(lid),
        "tray": tray,
        "front runner": box(wall, wall, z0 - 15, run_w, 10, 15),
        "back runner": box(wall, depth - wall - 10, z0 - 15, run_w, 10, 15),
    }
    return parts
