import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    if min(wide, deep, high) <= 0:
        raise ValueError(f"box with no size: {wide} x {deep} x {high}")
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))



def build():
    width, depth, height, board, under, shelves = 1000, 300, 1800, 22, 80, 5
    # 400 clear does not fit: 80 + 5 x 22 + 4 x 400 = 1790. The height, the lowest
    # shelf and the flush top are kept, and the spaces come out at 402.5.
    clear = (height - under - shelves * board) / (shelves - 1)
    parts = {
        "left side": box(0, 0, 0, board, depth, height),
        "right side": box(width - board, 0, 0, board, depth, height),
    }
    for n in range(1, shelves + 1):
        z = under + (n - 1) * (board + clear)
        parts[f"shelf {n}"] = box(board, 0, z, width - 2 * board, depth, board)
    return parts
