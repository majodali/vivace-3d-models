// The key by arithmetic (key.json, from key.py) and the key as models in our notation agree. Manifold is what
// compares them here. ../mark.py does so with OpenCascade, for our notation and for CadQuery, and
// needs CadQuery. key_test.py tries that it tells right from wrong.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import start, { type Manifold, type Mat4 } from "manifold-3d";
import { type Made, made } from "../export.ts";

type Turned = Made & { turns?: [number, number, number, "x" | "z", number][] };
const text = (name: string): string => readFileSync(new URL(name, import.meta.url), "utf8");
const key = JSON.parse(text("key.json")) as Record<string, { with: Record<string, number>; parts: Record<string, Turned> }[]>;

const engine = await start();
engine.setup();

function solid(p: Turned): Manifold {
  const one = ([shape, x, y, z, ...by]: (string | number)[]): Manifold =>
    (shape === "ball" ? engine.Manifold.sphere(Number(by[0]) / 2, 64) : engine.Manifold.cube(by as [number, number, number])).translate([x, y, z] as [number, number, number]);
  let s = p.cut.reduce((a, c) => a.subtract(one(c)), one(p.add[0]!));
  for (const [x, y, z, about, degrees] of p.turns ?? []) s = s.translate([-x, -y, -z]).rotate(about === "x" ? [degrees, 0, 0] : [0, 0, degrees]).translate([x, y, z]);
  const m = p.matrix;
  return m ? s.transform([0, 1, 2, 3].flatMap((c) => [m[0]![c]!, m[1]![c]!, m[2]![c]!, c === 3 ? 1 : 0]) as Mat4) : s;
}
const low = (parts: Record<string, Manifold>, still: string): number[] => [...parts[still]!.boundingBox().min];

for (const [thing, states] of Object.entries(key))
  test(thing, () => {
    for (const state of states) {
      const got = made(text(`models/${thing}.3d`), Object.fromEntries(Object.entries(state.with).map(([n, v]) => [n.replaceAll("_", " "), v])));
      assert.ok("parts" in got, JSON.stringify(got));
      assert.deepEqual(Object.keys(got.parts).sort(), Object.keys(state.parts).sort());
      const [a, b] = [got.parts, state.parts].map((ps) => Object.fromEntries(Object.entries(ps).map(([n, p]) => [n, solid(p)]))) as [Record<string, Manifold>, Record<string, Manifold>];
      const still = Object.keys(b)[0]!; // the first in the key never moves
      const [p, q] = [low(a, still), low(b, still)];
      for (const [name, want] of Object.entries(b)) {
        const at = a[name]!.translate(p.map((v, i) => q[i]! - v) as [number, number, number]);
        const out = at.subtract(want).volume() + want.subtract(at).volume();
        // a ball is turned here with its flat faces, so those need not fall together
        assert.ok(out < (state.parts[name]!.add[0]![0] === "ball" ? 0.02 * want.volume() : 1e-6 * want.surfaceArea()), `${name} ${JSON.stringify(state.with)}: ${out} mm3 out`);
      }
    }
  });

// What was marked with OpenCascade as right in all 18 states has to stay so as the reader changes.
const builders = ["3d-larger-1", "3d-larger-2", "3d-smaller-1", "3d-smaller-2", "3d-larger-apart"];
test("what the builders ended with is still read, and still in its place", () => {
  const box = (p: Turned) => solid(p).boundingBox();
  for (const who of builders)
    for (const [thing, states] of Object.entries(key))
      for (const state of states) {
        const got = made(text(`../answers/${who}/final/${thing}.3d`), Object.fromEntries(Object.entries(state.with).map(([n, v]) => [n.replaceAll("_", " "), v])));
        assert.ok("parts" in got, `${who}, ${thing}: ${JSON.stringify(got)}`);
        const still = Object.keys(state.parts)[0]!;
        const [p, q] = [box(got.parts[still]!).min, box(state.parts[still]!).min];
        for (const [name, want] of Object.entries(state.parts)) {
          const [a, b] = [box(got.parts[name]!), box(want)];
          const ball = want.add[0]![0] === "ball"; // its flat faces need not fall together
          for (const end of ["min", "max"] as const)
            for (const k of [0, 1, 2])
              assert.ok(Math.abs(a[end][k]! - p[k]! - (b[end][k]! - q[k]!)) < (ball ? 0.1 : 0.01), `${who}, ${thing}, ${name}`);
          assert.ok(Math.abs(solid(got.parts[name]!).volume() / solid(want).volume() - 1) < 1e-4, `${who}, ${thing}, ${name}`);
        }
      }
});
