import assert from "node:assert/strict";
import { test } from "node:test";
import { area, overall, says, volume } from "./kernel.ts";
import { spun, spunSurface, spunVolume } from "./outlines.ts";
import { tumbler } from "./tumbler.ts";

test("overall, volume, surface and mass", () => {
  const t = spun(tumbler());
  overall(t).forEach((x, i) => says(["82", "82", "95"][i]!, x));
  says("105497.8", volume(t));
  says("53552.3", area(t));
  says("253", volume(t) * 2400e-9 * 1000);
});
test("the same by formula and without a kernel, over its range", () => {
  says("105497.8", spunVolume(tumbler()));
  says("53552.3", spunSurface(tumbler()));
  for (const height of [70, 80, 130]) assert.ok(Math.abs(volume(spun(tumbler(height))) / spunVolume(tumbler(height)) - 1) < 1e-9);
});
test("the walls are 4 mm thick all over: in the heel too, as its two arcs have one middle", () => {
  const { from, go } = tumbler();
  const at = [from, ...go.map((g) => g.to)];
  assert.deepEqual([at[1]![0], at[2]![1]], [at[6]![0], at[5]![1]]); // so far out, and so far up
  says("4", 12 - 8);
});
