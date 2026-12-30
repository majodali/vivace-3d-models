"""A chest that stands against the wall, and a shelf over it."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(length=900, depth=400, height=420, board=20, shelf_height=870, lid_angle=0):
    # All the way as the lid goes up, from 0 to 95, at every whole degree:
    # - the handle stays at least 10 from the shelf, because a hand is on it
    # - the lid stays at least 10 from the shelf
    # - nothing overlaps
    hollow = box(board, board, board, length - 2 * board, depth - 2 * board, height - board)
    body = box(0, 0, 0, length, depth, height).cut(hollow)

    lid = box(0, 0, height, length, depth, board)
    handle = box((length - 160) / 2, -30, height + (board - 12) / 2, 160, 30, 12)

    # the lid is hinged along the body's top back edge, and its front goes up
    def opened(part):
        return part.rotate((0, depth, height), (1, depth, height), -lid_angle)

    # the back of the shelf is 60 behind the back of the chest, and shelf_height is to its underside
    shelf = box(0, depth + 60 - 250, shelf_height, length, 250, 25)

    return {"body": body, "lid": opened(lid), "handle": opened(handle), "shelf": shelf}
