"""A bookcase with evenly spaced shelves between two sides and uprights, and a thin back."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=1900, height=2000, depth=300, board=20, plinth=80, shelves=6):
    # A shelf may be at most 800 long, because a longer one sags under books.
    longest = 800
    inside = width - 2 * board
    # fewest uprights that leave every bay at most 800 wide, all equal
    uprights = 0
    while (inside - uprights * board) / (uprights + 1) > longest:
        uprights += 1
    bay = (inside - uprights * board) / (uprights + 1)
    # the lowest shelf is plinth above the floor, and the highest is level with the tops of the sides
    space = (height - plinth - shelves * board) / (shelves - 1)

    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
        # behind the sides, and down to the underside of the lowest shelf
        "back panel": box(0, depth, plinth, width, 8, height - plinth),
    }
    for k in range(1, uprights + 1):
        x = board + k * bay + (k - 1) * board
        parts[f"upright {k}"] = box(x, 0, plinth, board, depth, height - plinth)

    for b in range(1, uprights + 2):
        x = board + (b - 1) * (bay + board)
        for n in range(1, shelves + 1):
            z = plinth + (n - 1) * (space + board)
            shelf = box(x, 0, z, bay, depth, board)
            if b == 2:
                # a cable slot in the middle of the back edge: 80 wide, 25 from back to front
                cx = x + bay / 2
                shelf = shelf.cut(box(cx - 40, depth - 25, z - 1, 80, 26, board + 2))
            parts[f"bay {b} shelf {n}"] = shelf
    return parts
