import assert from "node:assert/strict";
import { test } from "node:test";
import { box, keepWithin, overall, overlap, says, volume } from "./kernel.ts";
import { body, knob, lid } from "./keepsake-box.ts";

const size = (written: string[], ...of: Parameters<typeof overall>) =>
  overall(...of).forEach((x, i) => says(written[i]!, x));

test("overall, shut and at 90°", () => {
  size(["218", "154", "101.5"], body, lid(), knob());
  size(["218", "150.5", "243"], body, lid(90), knob(90));
});
test("the body's volume", () => says("757476", volume(body)));
test("no parts overlap, at every whole degree of opening", () => {
  for (let a = 0; a <= 100; a++) {
    assert.ok(overlap(body, lid(a)) < 1e-6, `lid at ${a}°`);
    assert.ok(overlap(body, knob(a)) < 1e-6, `knob at ${a}°`);
  }
});
test("cut away: half the body, and the cut surfaces", () => {
  const behind = box([-50, 69, -50], [400, 400, 400]);
  says("378738", volume(keepWithin(body, behind)));
  const thin = 0.001; // a slice so thin that its volume gives the area of the cut
  const slice = box([-50, 69, -50], [400, thin, 400]);
  says("5364", (volume(keepWithin(body, slice)) + volume(keepWithin(lid(), slice))) / thin);
});
test("pulled apart", () => {
  const up = lid().translate([0, 0, 60]);
  const out = knob().translate([0, -60, 60]);
  size(["218", "214", "161.5"], body, up, out);
});
