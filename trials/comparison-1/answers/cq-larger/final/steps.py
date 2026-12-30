import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    if min(wide, deep, high) <= 0:
        raise ValueError(f"box with no size: {wide} x {deep} x {high}")
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))



def build(climb=1400, going=260, treads=7):
    long, wide, slab, landing, deep, thick = 4000, 1000, 150, 1200, 300, 40
    if treads < 1 or treads != int(treads):
        raise ValueError("treads must be a whole number, at least 1")
    treads = int(treads)
    if going <= 0:
        raise ValueError("going must be more than 0, or the steps do not go back")
    rise = climb / (treads + 1)
    landing_front = long - landing
    last_front = landing_front - deep
    if rise < thick:
        raise ValueError("steps lower than a tread is thick")
    if last_front - (treads - 1) * going < 0:
        raise ValueError("the first tread would reach past the front of the floor slab")
    parts = {
        "floor": box(0, 0, 0, wide, long, slab),
        "landing": box(0, landing_front, slab + climb - slab, wide, landing, slab),
    }
    for n in range(1, treads + 1):
        y = last_front - (treads - n) * going
        z = slab + n * rise - thick
        parts[f"tread {n}"] = box(0, y, z, wide, deep, thick)
    return parts
