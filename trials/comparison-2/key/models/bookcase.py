"""A bookcase with evenly spaced shelves between two sides, and a thin back."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=1900, height=2000, depth=300, board=20, plinth=80, shelves=6):
    # A shelf may be at most 800 long, because a longer one sags under books.
    uprights = 2
    shelf_length = (width - (uprights + 2) * board) / (uprights + 1)
    # The lowest shelf is plinth above the floor, and the highest is level with the tops of the sides.
    space = (height - plinth - shelves * board) / (shelves - 1)

    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
        # behind the sides, and down to the underside of the lowest shelf
        "back panel": box(0, depth, plinth, width, 8, height - plinth),
    }
    for k in range(1, uprights + 1):
        parts[f"upright {k}"] = box(k * (shelf_length + board), 0, plinth, board, depth, height - plinth)
    for k in range(1, uprights + 2):
        for n in range(1, shelves + 1):
            x, z = board + (k - 1) * (shelf_length + board), plinth + (n - 1) * (space + board)
            shelf = box(x, 0, z, shelf_length, depth, board)
            if k == 2:
                shelf = shelf.cut(box(x + (shelf_length - 80) / 2, depth - 25, z, 80, 25, board))
            parts[f"bay {k} shelf {n}"] = shelf
    return parts
