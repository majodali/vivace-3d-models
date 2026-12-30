import assert from "node:assert/strict";
import { test } from "node:test";
import { add, area, box, cut, cylinder, keepWithin, overall, says, volume, type V } from "./kernel.ts";
import { bracket } from "./shelf-bracket.ts";

const upDown: V = [0, 0, 1];
const frontBack: V = [0, 1, 0];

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
test("the volume, by formula and without a kernel", () => {
  const under = 30 * Math.sqrt(40 ** 2 - 30 ** 2) + 40 ** 2 * Math.asin(30 / 40); // the arch, 60 mm of a circle 80 mm across
  const all = under * 5 + 60 * 45 * 5 - 2 * Math.PI * 3.3 ** 2 * 5 - Math.PI * 4.2 ** 2 * 5 + (16 - 4 * Math.PI) * 60;
  says("23839.9", all);
  assert.ok(Math.abs(volume(bracket()) - all) < all * 1e-6);
});
