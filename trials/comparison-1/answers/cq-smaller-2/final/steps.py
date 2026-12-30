import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its left, front, bottom corner."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(climb=1400, going=260, treads=7):
    slab_w = 1000
    floor_d = 4000
    floor_t = 150
    landing_d = 1200
    landing_t = 150
    tread_d = 300
    tread_t = 40

    step = climb / (treads + 1)
    parts = {}
    parts["floor"] = box(0, 0, 0, slab_w, floor_d, floor_t)
    landing_front = floor_d - landing_d
    parts["landing"] = box(0, landing_front, floor_t + climb - landing_t, slab_w, landing_d, landing_t)

    last_front = landing_front - tread_d
    first_front = last_front - (treads - 1) * going
    for n in range(1, treads + 1):
        upper = floor_t + n * step
        front = first_front + (n - 1) * going
        parts[f"tread {n}"] = box(0, front, upper - tread_t, slab_w, tread_d, tread_t)
    return parts
