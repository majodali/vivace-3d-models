"""python key/key_test.py, with CadQuery. The models in models/, in both notations, are right by mark.py, and a
model with one thing wrong is marked wrong."""
import os
import sys
import tempfile

here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.dirname(here)]
from mark import THINGS, answer, compare, made  # noqa: E402

models = os.path.join(here, "models")


def marked(folder, thing, sizes):
    still, parts = THINGS[thing][0](**sizes)
    return compare(answer(folder, thing, sizes), still, {n: made(p) for n, p in parts.items()})


def wrong(file, a, b, sizes, says):
    """With a in the file made b, what is said has to hold says."""
    thing, ending = file.split(".")
    text = open(os.path.join(models, file)).read()
    assert text.count(a) >= 1, (file, a)
    with tempfile.TemporaryDirectory() as folder:
        open(os.path.join(folder, file), "w").write(text.replace(a, b, 1))
        got = marked(folder, thing, sizes)
    assert says in got, (file, a, b, got)


for thing, (_, states) in THINGS.items():
    for ending in ("3d", "py"):
        with tempfile.TemporaryDirectory() as folder:
            os.symlink(os.path.join(models, f"{thing}.{ending}"), os.path.join(folder, f"{thing}.{ending}"))
            for sizes in states:
                assert not marked(folder, thing, sizes), (thing, ending, sizes, marked(folder, thing, sizes))

wrong("tool-box.py", "-54)", "-53)", {}, "tray (")
wrong("tool-box.py", "lid_angle)", "-lid_angle)", {"compartments": 3, "lid_angle": 70}, "lid (")
wrong("tool-box.3d", "its top is 90 mm below", "its top is 89 mm below", {}, "body (")
wrong("wall-cabinet.py", "244).hLine(-40).vLine(40).lineTo(16 - half, 284)", "284).lineTo(56 - half, 284).vLine(-40).hLine(-40)", {}, "shelf 1 (")  # the notch at the left
wrong("wall-cabinet.3d", "about its left back edge", "about its left front edge", {"left_angle": 90, "right_angle": 35}, "left door (")
wrong("screen.py", "z, angle_2)", "z, -angle_2)", {"angle_1": 60, "angle_2": 120, "angle_3": 90}, "panel 2 (")
wrong("screen.3d", "    fixed to panel 3\n", "    fixed to panel 2\n", {"angle_1": 60, "angle_2": 120, "angle_3": 90}, "knob (")
wrong("tool-box.py", "(-length, 0, 95)", "(-length, 0.02, 95)", {}, "body (")  # by a fiftieth of a millimetre
wrong("chest.py", "shelf_height=960", "shelf_height=950", {}, "shelf (")
wrong("bookcase.py", "if k == 2:", "if k == 3:", {}, "bay 2 shelf 1 (")
wrong("bookcase.py", "uprights = 2", "uprights = 3", {}, "not asked for")
wrong("armchair.3d", "left and right: its own", "left and right: as you face it", {}, "wrong: ")
wrong("armchair.py", "width - 145", "width - 144.9", {}, "left arm (")
wrong("armchair.3d", "the left arm, left to right", "the left arm", {}, "contradiction")
print("right is marked right, and wrong is marked wrong")
