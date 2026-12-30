"""The right answers, by arithmetic, for mark.py. Every place is a sum of numbers from the
description. key_test.py tries it against models written separately, in both notations.

A part is a list of solids to add and a list to cut, each ("box", x, y, z, wide, deep, high) or
("ball", x, y, z, across), and the turns it goes through, first to last: (x, y, z of a point on the
line, "x" or "z" for its direction, degrees by the right hand).
x goes to the right as you face it, y to the back, z up."""
import math


def box(*a):
    return ("box", *a)


def part(solid, cuts=(), turns=()):
    return {"add": [solid], "cut": list(cuts), "turns": list(turns)}


def tool_box(length=480, compartments=4, lid_angle=0):
    n = compartments
    tray = length - 24 - 2
    each = (tray - 6 * (n + 1)) / n
    hole = lambda x: box(x, 70, 80, 12, 100, 30)
    return "body", {
        "body": part(box(0, 0, 0, length, 240, 200), [box(12, 12, 12, length - 24, 216, 188), hole(0), hole(length - 12)]),
        "lid": part(box(0, 0, 200, length, 240, 12), turns=[(0, 240, 200, "x", -lid_angle)]),
        "tray": part(box(13, 13, 135, tray, 214, 60), [box(13 + 6 + k * (each + 6), 19, 141, each, 202, 54) for k in range(n)]),
        "front runner": part(box(12, 12, 120, length - 24, 10, 15)),
        "back runner": part(box(12, 218, 120, length - 24, 10, 15)),
    }


def wall_cabinet(width=800, shelves=2, left_angle=0, right_angle=0):
    w, n = width, shelves
    space = (700 - 32 - 16 * n) / (n + 1)
    door = (w - 4 - 3) / 2
    left, right = [(2, 0, 0, "z", -left_angle)], [(w - 2, 0, 0, "z", right_angle)]
    parts = {
        "body": part(box(0, 0, 0, w, 300, 700), [box(16, 0, 16, w - 32, 284, 668)]),
        "left door": part(box(2, -18, 2, door, 18, 696), turns=left),
        "right door": part(box(w - 2 - door, -18, 2, door, 18, 696), turns=right),
        "left handle": part(box(2 + door - 40 - 12, -48, 62, 12, 30, 120), turns=left),
        "right handle": part(box(w - 2 - door + 40, -48, 62, 12, 30, 120), turns=right),
    }
    for k in range(n):
        z = 16 + space + k * (16 + space)
        parts[f"shelf {k + 1}"] = part(box(16, 20, z, w - 32, 264, 16), [box(w - 16 - 40, 244, z, 40, 40, 16)])
    return "body", parts


def screen(panel_width=500, panel_height=1700, angle_1=0, angle_2=0, angle_3=0):
    w, h = panel_width, panel_height
    first = (60, 0, 0, "z", -angle_1)
    second = (60 + w, 30, 0, "z", angle_2)
    third = (60 + 2 * w, 0, 0, "z", -angle_3)
    turns = [[first], [second, first], [third, second, first]]  # the last hinge first: it carries nothing else
    parts = {"post": part(box(0, 0, 0, 60, 60, 1800))}
    for k in range(3):
        x = 60 + k * w
        parts[f"panel {k + 1}"] = part(box(x, 0, 50, w, 30, h), [box(x + (w - 260) / 2, 0, 50 + h - 600, 260, 30, 400)], turns[k])
    parts["knob"] = part(("ball", 60 + 3 * w + 20, 15, 50 + h / 2, 40), turns=turns[2])
    return "post", parts


def shelf_height(depth):
    """The lowest that is so many whole centimetres above 870, with 10 clear of the handle at every whole degree. The
    handle's upper front corner is what comes nearest: 30 in front of the lid, and 16 above the hinge."""
    out = depth + 30
    highest = max(420 + out * math.sin(math.radians(a)) + 16 * math.cos(math.radians(a)) for a in range(96))
    return 870 + 10 * max(0, math.ceil((highest + 10 - 870) / 10 - 1e-9))


def chest(length=900, lid_angle=0):
    d = 490
    turns = [(0, d, 420, "x", -lid_angle)]
    return "body", {
        "body": part(box(0, 0, 0, length, d, 420), [box(20, 20, 20, length - 40, d - 40, 400)]),
        "lid": part(box(0, 0, 420, length, d, 20), turns=turns),
        "handle": part(box((length - 160) / 2, -30, 424, 160, 30, 12), turns=turns),
        "shelf": part(box(0, d + 60 - 250, shelf_height(d), length, 250, 25)),
    }


def bookcase(width=1900, height=2000, shelves=6):
    b, n = 20, shelves
    bay = (width - 4 * b) / 3  # with one upright the shelves would be 920 long, and 800 is the most
    space = (height - 80 - n * b) / (n - 1)
    parts = {
        "left side": part(box(0, 0, 0, b, 300, height)),
        "right side": part(box(width - b, 0, 0, b, 300, height)),
        "back panel": part(box(0, 300, 80, width, 8, height - 80)),
    }
    for k in (1, 2):
        parts[f"upright {k}"] = part(box(k * (bay + b), 0, 80, b, 300, height - 80))
    for k in range(3):
        for m in range(n):
            x, z = b + k * (bay + b), 80 + m * (space + b)
            slot = [box(x + bay / 2 - 40, 275, z, 80, 25, b)] if k == 1 else []
            parts[f"bay {k + 1} shelf {m + 1}"] = part(box(x, 0, z, bay, 300, b), slot)
    return "left side", parts


def armchair(width=820, depth=780, seat_height=430):
    # the sitter's left is at the greater x. The left arm is 200 wide, and the pocket is on the right arm
    seat = width - 140 - 200
    return "backrest", {
        "right arm": part(box(0, 0, 0, 140, depth, 610)),
        "left arm": part(box(140 + seat, 0, 0, 200, depth, 610), [box(140 + seat + 55, 100, 560, 90, 90, 50)]),
        "backrest": part(box(140, depth - 170, 0, seat, 170, 880)),
        "seat": part(box(140, 0, seat_height - 290, seat, depth - 170, 290)),
        "book pocket": part(box(-35, 180, 330, 35, 250, 210)),
    }


THINGS = {
    "tool-box": (tool_box, [{}, {"length": 620, "compartments": 5}, {"compartments": 3, "lid_angle": 70}]),
    "wall-cabinet": (wall_cabinet, [{}, {"width": 1000, "shelves": 3}, {"left_angle": 90, "right_angle": 35}]),
    "screen": (screen, [{}, {"panel_width": 420, "panel_height": 1900, "angle_1": 30}, {"angle_1": 60, "angle_2": 120, "angle_3": 90}]),
    "chest": (chest, [{}, {"lid_angle": 60}, {"length": 1100, "lid_angle": 30}]),
    "bookcase": (bookcase, [{}, {"shelves": 4}, {"width": 2300, "height": 1800}]),
    "armchair": (armchair, [{}, {"width": 900}, {"depth": 850, "seat_height": 460}]),
}


if __name__ == "__main__":  # python key/key.py > key/key.json, for key.test.ts
    import json

    print(json.dumps({thing: [{"with": sizes, "parts": key(**sizes)[1]} for sizes in states] for thing, (key, states) in THINGS.items()}))
