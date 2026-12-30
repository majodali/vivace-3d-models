"""A bookcase with evenly spaced shelves between two sides, and a thin back."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=1900, height=2000, depth=300, board=20, plinth=80, shelves=6):
    # A shelf may be at most 800 long, because a longer one sags under books.
    # So there are as few uprights as give bays no wider than that.
    uprights = 0
    while (width - 2 * board - uprights * board) / (uprights + 1) > 800:
        uprights += 1
    shelf_length = (width - 2 * board - uprights * board) / (uprights + 1)
    # The lowest shelf is plinth above the floor, and the highest is level with the tops of the sides.
    space = (height - plinth - shelves * board) / (shelves - 1)

    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
        # behind the sides, and down to the underside of the lowest shelf
        "back panel": box(0, depth, plinth, width, 8, height - plinth),
    }
    # uprights: from the underside of the lowest shelf to the tops of the sides
    for u in range(1, uprights + 1):
        x = board + u * shelf_length + (u - 1) * board
        parts[f"upright {u}"] = box(x, 0, plinth, board, depth, height - plinth)

    for bay in range(1, uprights + 2):
        x = board + (bay - 1) * (shelf_length + board)
        for n in range(1, shelves + 1):
            z = plinth + (n - 1) * (space + board)
            shelf = box(x, 0, z, shelf_length, depth, board)
            if bay == 2:
                # a cable slot in the middle of the back edge
                shelf = shelf.cut(box(x + (shelf_length - 80) / 2, depth - 25, z, 80, 25, board))
            parts[f"bay {bay} shelf {n}"] = shelf
    return parts
