"""python mark.py FOLDER

Marks the models in a folder against key/key.py: every part there, by its name, and nothing else,
and nowhere more than 0.01 mm between it and the right one. Where the whole thing is, is not
marked: one part that stays still is taken as the place to measure from."""
import json
import os
import subprocess
import sys

here = os.path.dirname(os.path.abspath(__file__))
sys.path[:0] = [here, os.path.join(here, "key")]
from key import THINGS  # noqa: E402
from solids import cq, from_python, made  # noqa: E402


def from_ours(file, sizes):
    out = subprocess.run(["node", os.path.join(here, "export.ts"), file, json.dumps({k.replace("_", " "): v for k, v in sizes.items()})], capture_output=True, text=True)
    got = json.loads(out.stdout) if out.stdout else {"error": out.stderr.strip().split("\n")[-1]}
    return got["error"] if "error" in got else {n: made(p) for n, p in got["parts"].items()}


def answer(folder, thing, sizes):
    ours, theirs = (f"{folder}/{thing}.{e}" for e in ("3d", "py"))
    try:
        return from_ours(ours, sizes) if os.path.exists(ours) else from_python(theirs, sizes) if os.path.exists(theirs) else "no file"
    except Exception as e:  # whatever a builder's code does wrong
        return f"does not run: {type(e).__name__}: {e}"


def out(a, b):
    """How thick what a has and b has not is. A skin has two faces, so that is its volume by half its area."""
    left = a.cut(b)
    # one by one, as a thin skin somewhere would hide a hole elsewhere
    return max((2 * s.Volume() / s.Area() for s in left.Solids()), default=0)


def compare(got, still, want):
    """What is wrong, or nothing."""
    if isinstance(got, str):
        return got
    missing, more = [n for n in want if n not in got], [n for n in got if n not in want]
    if missing or more:
        return "; ".join(filter(None, [missing and f"missing {', '.join(missing)}", more and f"not asked for {', '.join(more)}"]))
    a, b = got[still].BoundingBox(), want[still].BoundingBox()
    by = cq.Vector(b.xmin - a.xmin, b.ymin - a.ymin, b.zmin - a.zmin)
    wrong = []
    for name, w in want.items():
        g = got[name].translate(by)
        try:
            off = max(out(g, w), out(w, g))
        except Exception as e:
            off = f"{type(e).__name__}"
        if isinstance(off, str) or off > 0.01:
            p, q = g.BoundingBox(), w.BoundingBox()
            say = lambda b: "[" + ", ".join(f"{v:.5g}" for v in (b.xmin, b.ymin, b.zmin, b.xlen, b.ylen, b.zlen)) + "]"
            wrong.append(f"{name} ({say(p)}, not {say(q)}; {off if isinstance(off, str) else f'{off:.3g} mm'} out)")
    return f"wrong: {'; '.join(wrong)}" if wrong else ""


if __name__ == "__main__":
    folder, *only = sys.argv[1:]
    right = 0
    for thing, (key, states) in THINGS.items():
        if only and thing not in only:
            continue
        for sizes in states:
            still, parts = key(**sizes)
            why = compare(answer(folder, thing, sizes), still, {n: made(p) for n, p in parts.items()})
            right += not why
            print(f"{'WRONG' if why else 'right'}  {thing}{' with ' if sizes else ''}{', '.join(f'{k} {v}' for k, v in sizes.items())}{': ' + why if why else ''}")
    print(right)
