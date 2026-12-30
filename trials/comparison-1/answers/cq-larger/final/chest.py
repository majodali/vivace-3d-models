import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    if min(wide, deep, high) <= 0:
        raise ValueError(f"box with no size: {wide} x {deep} x {high}")
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))



def build(width=900, depth=450, height=1000, drawers=4):
    board, back, front, under, gap, short, top_gap = 18, 8, 18, 70, 4, 2, 4
    if drawers < 1 or drawers != int(drawers):
        raise ValueError("drawers must be a whole number, at least 1")
    drawers = int(drawers)
    if depth <= front + back:
        raise ValueError(f"depth must be more than {front + back}: a drawer front and the back panel")
    if width <= 2 * board:
        raise ValueError(f"width must be more than {2 * board}, the two sides")
    if height - top_gap - under - (drawers - 1) * gap <= 0 or height <= under + 2 * board:
        raise ValueError("height is too small for the boards and this many drawers")
    carcass = depth - front         # the sides and boards start behind the fronts
    inside = width - 2 * board
    opening = height - board - (under + board)
    parts = {
        "left side": box(0, front, 0, board, carcass, height),
        "right side": box(width - board, front, 0, board, carcass, height),
        "top board": box(board, front, height - board, inside, carcass, board),
        "bottom board": box(board, front, under, inside, carcass, board),
        "back panel": box(board, depth - back, under + board, inside, back, opening),
    }
    high = (height - top_gap - under - (drawers - 1) * gap) / drawers
    for n in range(1, drawers + 1):
        z = under + (n - 1) * (high + gap)
        parts[f"drawer front {n}"] = box(short, 0, z, width - 2 * short, front, high)
    return parts
