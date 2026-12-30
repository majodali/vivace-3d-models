// What the two engines get right and wrong (docs/findings.md, F1 to F3). These pin
// behaviour that the design rests on: if one fails after an upgrade, read the finding.

import assert from "node:assert/strict";
import { test } from "node:test";
import Module from "manifold-3d";
import { ball, box, cut, cylinder, gap, overlap, volume, type V } from "./kernel.ts";

const wasm = await Module();
wasm.setup();
const M = wasm.Manifold;
const up: V = [0, 0, 1];
const plateByHand = 80 * 40 * 10 - Math.PI * 25 * 10;

test("OpenCascade is exact for a drilled plate and two balls; Manifold is not", () => {
  const exact = cut(box([0, 0, 0], [80, 40, 10]), cylinder(10, [40, 20, 0], up, 10));
  assert.ok(Math.abs(volume(exact) - plateByHand) < 1e-6);
  const apart = Math.hypot(17, 13, 9) - 20;
  assert.ok(Math.abs(gap(ball(20, [0, 0, 0]), ball(20, [17, 13, 9])) - apart) < 1e-6);

  const faceted = M.cube([80, 40, 10]).subtract(M.cylinder(10, 5, 5, 32).translate([40, 20, 0]));
  assert.ok(faceted.volume() - plateByHand > 1);
  const facetedGap = M.sphere(10, 32).minGap(M.sphere(10, 32).translate([17, 13, 9]), 100);
  assert.ok(facetedGap - apart > 0.1);
});

test("Manifold: a pin that fits its hole exactly overlaps it, when the facets are out of step", () => {
  const plate = M.cube([80, 40, 10]).subtract(M.cylinder(10, 5, 5, 64).translate([40, 20, 0]));
  const pin = M.cylinder(10, 5, 5, 64).rotate([0, 0, 360 / 128]).translate([40, 20, 0]);
  assert.ok(plate.intersect(pin).volume() > 0.1);
  const exactPlate = cut(box([0, 0, 0], [80, 40, 10]), cylinder(10, [40, 20, 0], up, 10));
  assert.ok(overlap(exactPlate, cylinder(10, [40, 20, 0], up, 10)) < 1e-6);
});

test("Manifold: 10 km from the origin an overlap of 0.5 mm is missed without an error", () => {
  const at = (far: number) => M.cube(1).translate([far, far, 0]).intersect(M.cube(1).translate([far + 0.5, far, 0]));
  assert.ok(Math.abs(at(0).volume() - 0.5) < 1e-9);
  assert.equal(at(1e7).volume(), 0);
  assert.equal(at(1e7).status(), "NoError");
  assert.ok(Math.abs(overlap(box([1e7, 1e7, 0], [1, 1, 1]), box([1e7 + 0.5, 1e7, 0], [1, 1, 1])) - 0.5) < 1e-6);
});
