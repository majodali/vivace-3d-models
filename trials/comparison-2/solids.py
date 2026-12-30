"""Solids for marking and for showing, built with CadQuery from either side's answers."""
import importlib.util

import cadquery as cq


def one(s):
    if s[0] == "ball":
        _, x, y, z, across = s
        return cq.Solid.makeSphere(across / 2, cq.Vector(0, 0, 0), cq.Vector(0, 0, 1), -90, 90, 360).translate(cq.Vector(x, y, z))
    _, x, y, z, wide, deep, high = s
    return cq.Solid.makeBox(wide, deep, high, cq.Vector(x, y, z))


def made(p):
    """From the shape that key.py and export.ts use."""
    solid = one(p["add"][0])
    if p.get("cut"):
        solid = solid.cut(*[one(c) for c in p["cut"]])
    for x, y, z, about, degrees in p.get("turns", []):
        if degrees:
            end = (x + 1, y, z) if about == "x" else (x, y, z + 1)
            solid = solid.rotate(cq.Vector(x, y, z), cq.Vector(*end), degrees)
    if p.get("matrix"):
        solid = solid.transformGeometry(cq.Matrix(p["matrix"]))
    return solid


def from_python(file, sizes):
    """What a CadQuery model builds, each part as one shape."""
    spec = importlib.util.spec_from_file_location("model", file)
    model = importlib.util.module_from_spec(spec)
    spec.loader.exec_module(model)
    return {name: shape_of(part) for name, part in model.build(**sizes).items()}


def shape_of(part):
    if hasattr(part, "toCompound"):  # an assembly
        return part.toCompound()
    if hasattr(part, "vals"):
        shapes = part.vals()
        return shapes[0] if len(shapes) == 1 else cq.Compound.makeCompound(shapes)
    return part
