"""A bookcase with evenly spaced shelves between two sides, and a thin back."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=800, height=2000, depth=300, board=20, plinth=80, shelves=6):
    # A shelf may be at most 800 long, because a longer one sags under books.
    shelf_length = width - 2 * board
    # The lowest shelf is plinth above the floor, and the highest is level with the tops of the sides.
    space = (height - plinth - shelves * board) / (shelves - 1)

    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
        # behind the sides, and down to the underside of the lowest shelf
        "back panel": box(0, depth, plinth, width, 8, height - plinth),
    }
    for n in range(1, shelves + 1):
        z = plinth + (n - 1) * (space + board)
        parts[f"shelf {n}"] = box(board, 0, z, shelf_length, depth, board)
    return parts
