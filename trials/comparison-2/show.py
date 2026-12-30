"""How big the box round each part of a CadQuery model is, and where, and its volume."""
import sys

from solids import from_python

file, *rest = sys.argv[1:]
sizes = {k: float(v) if "." in v else int(v) for k, v in (r.split("=") for r in rest)}
for name, s in from_python(file, sizes).items():
    b = s.BoundingBox()
    x, y, z, w, d, h, v = (f"{v + 0:.7g}" for v in (b.xmin, b.ymin, b.zmin, b.xlen, b.ylen, b.zlen, s.Volume()))
    print(f"{name}: {w} wide, {d} deep, {h} high; from x {x}, y {y}, z {z}; volume {v}")
