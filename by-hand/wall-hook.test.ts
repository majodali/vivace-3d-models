import assert from "node:assert/strict";
import { test } from "node:test";
import { area, overall, says, volume } from "./kernel.ts";
import { areaIn, lengthOf } from "./outlines.ts";
import { hook, side } from "./wall-hook.ts";

test("overall, volume, surface and mass", () => {
  const h = hook();
  overall(h).forEach((x, i) => says(["20", "40", "90"][i]!, x));
  says("11046.8", volume(h));
  says("6949.5", area(h));
  says("86.7", volume(h) * 7850e-9 * 1000);
});
test("the same by formula and without a kernel", () => {
  const seen = 70 * 4 + (Math.PI * (20 ** 2 - 16 ** 2)) / 2 + (4 * (15 + 12)) / 2; // the upright strip, half a ring, and the nose
  assert.ok(Math.abs(areaIn(side) - seen) < 1e-9);
  says("11046.8", seen * 20 - 2 * Math.PI * 2.5 ** 2 * 4);
  const round = 70 + 20 * Math.PI + 15 + 5 + 12 + 16 * Math.PI + 70 + 4; // the lip is 3, 4, 5
  assert.ok(Math.abs(lengthOf(side) - round) < 1e-9);
  says("6949.5", 2 * seen + round * 20 + 2 * (2 * Math.PI * 2.5 * 4 - 2 * Math.PI * 2.5 ** 2));
});
test("what goes in between the nose and the face", () => {
  for (const thickness of [3, 4, 5]) assert.ok(40 - 2 * thickness >= 25);
});
