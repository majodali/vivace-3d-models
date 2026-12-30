"""How big each part of a CadQuery model is, and where. For readers, or as JSON for mark.ts."""
import importlib.util
import json
import sys


def boxes(file, sizes):
    spec = importlib.util.spec_from_file_location("model", file)
    model = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(model)
    found = {}
    for name, part in model.build(**sizes).items():
        shape = part.val() if hasattr(part, "val") else part
        shapes = part.vals() if hasattr(part, "vals") else [shape]
        b = shape.BoundingBox()
        volume = sum(s.Volume() for s in shapes)
        whole = abs(volume - b.xlen * b.ylen * b.zlen) < 1e-3 * max(1, b.xlen * b.ylen * b.zlen) ** 0.5 + 1
        found[name] = {"box": [b.xmin, b.ymin, b.zmin, b.xlen, b.ylen, b.zlen], "whole": len(shapes) == 1 and whole}
    return found


if __name__ == "__main__":
    file, *rest = sys.argv[1:]
    as_json = "--json" in rest
    sizes = {k: float(v) if "." in v else int(v) for k, v in (r.split("=") for r in rest if r != "--json")}
    parts = boxes(file, sizes)
    if as_json:
        print(json.dumps(parts))
    else:
        for name, p in parts.items():
            x, y, z, w, d, h = (f"{v + 0:.6g}" for v in p["box"])
            print(f"{name}: {w} wide, {d} deep, {h} high; from x {x}, y {y}, z {z}" + ("" if p["whole"] else "  (not a box)"))
