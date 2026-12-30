import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(climb=1400, going=260, treads=7):
    floor_d, landing_d, width, slab_t = 4000, 1200, 1000, 150
    tread_d, tread_t = 300, 40

    floor_top = slab_t
    rise = climb / (treads + 1)            # floor, each tread and landing: equal rises
    landing_front = floor_d - landing_d
    landing_top = floor_top + climb

    parts = {
        "floor": box(0, 0, 0, width, floor_d, slab_t),
        "landing": box(0, landing_front, landing_top - slab_t, width, landing_d, slab_t),
    }
    # Anchored at the back: the last tread's back is level with the landing's front.
    last_front = landing_front - tread_d
    for n in range(1, treads + 1):
        front = last_front - (treads - n) * going
        top = floor_top + n * rise
        parts[f"tread {n}"] = box(0, front, top - tread_t, width, tread_d, tread_t)
    return parts
