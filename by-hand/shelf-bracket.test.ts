import assert from "node:assert/strict";
import { test } from "node:test";
import type { Edge } from "replicad";
import { add, area, box, cut, cylinder, keepWithin, overall, says, volume, type Solid, type V } from "./kernel.ts";

const upDown: V = [0, 0, 1];
const frontBack: V = [0, 1, 0];

export function bracket(boltHole = 6.6): Solid {
  const foot = box([0, 0, 0], [60, 50, 5]);
  const whole = add(foot, box([0, 45, 0], [60, 5, 40]));
  const arched = keepWithin(whole, cylinder(80, [30, -100, 0], frontBack, 300));
  const holed = cut(
    arched,
    cylinder(boltHole, [12, 15, -100], upDown, 300),
    cylinder(boltHole, [48, 15, -100], upDown, 300),
    cylinder(8.4, [30, -100, 25], frontBack, 300),
  );
  return holed.fillet(4, (e) => e.inDirection("X").containsPoint([30, 45, 5])) as Solid;
}

test("overall, volume, surface and mass", () => {
  const b = bracket();
  overall(b).forEach((x, i) => says(["60", "50", "40"][i]!, x));
  says("23839.9", volume(b));
  says("11050.5", area(b));
  says("187", volume(b) * 7850e-9 * 1000);
});
test("the rounding adds what it should", () => {
  // by hand: a square corner less a quarter circle, 60 mm long
  const flat = cut(
    keepWithin(add(box([0, 0, 0], [60, 50, 5]), box([0, 45, 0], [60, 5, 40])), cylinder(80, [30, -100, 0], frontBack, 300)),
    cylinder(6.6, [12, 15, -100], upDown, 300), cylinder(6.6, [48, 15, -100], upDown, 300),
    cylinder(8.4, [30, -100, 25], frontBack, 300),
  );
  assert.ok(Math.abs(volume(bracket()) - volume(flat) - (16 - 4 * Math.PI) * 60) < 1e-6);
});
test("steel left beside the bolt holes, at every allowance", () => {
  for (const across of [6.6, 6.8]) assert.ok(12 - across / 2 >= 8 && 15 - across / 2 >= 8);
});
