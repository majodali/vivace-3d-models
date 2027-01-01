import assert from "node:assert/strict";
import { test } from "node:test";
import { overall, overlap, says, sub, volume, type V } from "./kernel.ts";
import { blend, blendVolume, body, buried, handle, unblended } from "./mug.ts";
import { spun, spunVolume } from "./outlines.ts";

const pipe = Math.PI * 6 ** 2 * (14 + (15 * Math.PI) / 2 + 20 + (15 * Math.PI) / 2 + 14); // a circle, as far as its middle goes
const all = spunVolume(body) + pipe - 2 * buried() + 2 * blendVolume();

test("overall, volume and mass, by formula", () => {
  overall(unblended()).forEach((x, i) => says(["115", "82", "95"][i]!, x));
  says("116940.9", all);
  says("281", all * 2400e-9 * 1000);
});
test("without the blends, as OpenCascade has it", () => {
  const near = (a: number, b: number, part: number) => assert.ok(Math.abs(a / b - 1) < part, `${a}, and by formula ${b}`);
  near(volume(spun(body)), spunVolume(body), 1e-9);
  near(volume(handle()), pipe, 1e-9);
  // where a round thing goes into another it follows the line between them only so closely
  near(overlap(spun(body), handle()), 2 * buried(), 1e-5);
  near(volume(unblended()), all - 2 * blendVolume(), 2e-6);
});
test("the handle ends inside the wall, and leaves room for fingers", () => {
  assert.ok(41 - 2 > 37 && Math.hypot(41 - 2, 6) < 41); // its flat end is between the two sides of the wall, out to its edge
  assert.ok(14 - 2 + 15 >= 26 && 14 - 2 + 15 - 6 >= 20);
});
test("a blend starts on the handle, ends on the wall, and touches both", () => {
  const step = (a: V, b: V): V => { const d = sub(b, a); const long = Math.hypot(...d); return d.map((x) => x / long) as V; };
  for (let i = 0; i < 24; i++) {
    const angle = (i * Math.PI) / 12;
    const [start, end] = [blend(angle, 0), blend(angle, 1)];
    assert.ok(Math.abs(Math.hypot(start[1], start[2]) - 6) < 1e-12 && Math.abs(Math.hypot(end[0], end[1]) - 41) < 1e-12);
    assert.ok(Math.abs(start[0] - Math.sqrt(41 ** 2 - start[1] ** 2) - 10) < 1e-12);
    const [off, on] = [step(start, blend(angle, 1e-6)), step(blend(angle, 1 - 1e-6), end)];
    assert.ok(Math.hypot(off[1], off[2]) < 1e-5, "it sets off along the handle");
    assert.ok(Math.abs(on[0] * end[0] + on[1] * end[1]) / 41 < 1e-5, "it comes in along the wall");
  }
});
test("the two blends stay on what is straight of the wall and of the arms", () => {
  assert.ok(95 - 17 + 12 <= 95 - 1.5 && 95 - 67 - 12 >= 12);
  assert.ok(41 + 10 <= 41 - 2 + 14);
});
