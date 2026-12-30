"""A bookcase divided into bays by uprights, with evenly spaced shelves, and a cable slot in bay 2."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=1900, height=2000, depth=300, board=20, plinth=80, shelves=6):
    # A shelf may be at most 800 long, because a longer one sags under books.
    longest = 800
    inside = width - 2 * board
    uprights = 0
    while (inside - uprights * board) / (uprights + 1) > longest:
        uprights += 1
    bay = (inside - uprights * board) / (uprights + 1)
    space = (height - plinth - shelves * board) / (shelves - 1)

    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
        "back panel": box(0, depth, plinth, width, 8, height - plinth),
    }
    for k in range(uprights):
        x = board + (k + 1) * bay + k * board
        parts[f"upright {k + 1}"] = box(x, 0, plinth, board, depth, height - plinth)
    for b in range(uprights + 1):
        x = board + b * (bay + board)
        for n in range(1, shelves + 1):
            z = plinth + (n - 1) * (space + board)
            shelf = box(x, 0, z, bay, depth, board)
            if b == 1:
                slot_x = x + bay / 2 - 40
                shelf = shelf.cut(box(slot_x, depth - 25, z - 1, 80, 26, board + 2))
            parts[f"bay {b + 1} shelf {n}"] = shelf
    return parts
