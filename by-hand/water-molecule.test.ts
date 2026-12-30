import { test } from "node:test";
import { add, ball, distance, rad, says, volume, type V } from "./kernel.ts";

test("the third side, and the whole's volume", () => {
  const half = rad(104.45 / 2);
  const h1: V = [95.84 * Math.sin(half), 0, 95.84 * Math.cos(half)];
  const h2: V = [-h1[0], 0, h1[2]];
  says("151.5", distance(h1, h2));
  says("19.31", volume(add(ball(304, [0, 0, 0]), ball(240, h1), ball(240, h2))) / 1e6);
});
