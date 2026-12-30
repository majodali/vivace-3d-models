"""An armchair with a pocket for books on the outside of one arm and a hole for a cup in the other."""
import cadquery as cq


def box(x, y, z, wide, deep, high):
    """A box from its corner that is lowest in x, y and z."""
    return cq.Workplane("XY").box(wide, deep, high, centered=False).translate((x, y, z))


def build(width=820, depth=780, seat_height=430):
    # Left and right are those of whoever sits in it. x goes to the right of someone who
    # stands in front and faces the chair, so the left arm is the one at the greater x.
    arm = 140
    # the left arm is 60 wider, and the seat and backrest narrower by as much
    left = arm + 60
    between = width - arm - left
    # a square hole for a cup: in the middle of the left arm, 100 behind its front
    hole = box(width - left + (left - 90) / 2, 100, 610 - 50, 90, 90, 50)
    return {
        "right arm": box(0, 0, 0, arm, depth, 610),
        "left arm": box(width - left, 0, 0, left, depth, 610).cut(hole),
        "backrest": box(arm, depth - 170, 0, between, 170, 880),
        # the seat's upper face is seat_height above the floor
        "seat": box(arm, 0, seat_height - 290, between, depth - 170, 290),
        # on the outside of the right arm, 180 behind its front and 70 below its top
        "book pocket": box(-35, 180, 610 - 70 - 210, 35, 250, 210),
    }
