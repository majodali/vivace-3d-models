import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { distance, says, type V } from "./kernel.ts";

const lines = readFileSync(new URL("../examples/garden-ground.obj", import.meta.url), "utf8").split("\n");
const read = (sort: string) => lines.filter((l) => l.startsWith(sort + " ")).map((l) => l.split(" ").slice(1).map(Number));
const points = read("v") as V[];
const faces = read("f").map((f) => f.map((i) => points[i - 1]!) as [V, V, V]);

function groundAt(x: number, y: number): V {
  for (const [a, b, c] of faces) {
    const d = (b[1] - c[1]) * (a[0] - c[0]) + (c[0] - b[0]) * (a[1] - c[1]);
    const p = ((b[1] - c[1]) * (x - c[0]) + (c[0] - b[0]) * (y - c[1])) / d;
    const q = ((c[1] - a[1]) * (x - c[0]) + (a[0] - c[0]) * (y - c[1])) / d;
    if (Math.min(p, q, 1 - p - q) >= -1e-9) return [x, y, p * a[2] + q * b[2] + (1 - p - q) * c[2]];
  }
  throw new Error(`no ground at ${x}, ${y}`);
}

test("posts and rails", () => {
  const corners: [number, number][] = [[1, 2], [9, 2], [13.8, 5.6]];
  const posts: V[] = [];
  let left = 0; // how far into this stretch the next post is
  corners.slice(1).forEach(([bx, by], i) => {
    const [ax, ay] = corners[i]!;
    const long = Math.hypot(bx - ax, by - ay);
    for (; left <= long + 1e-9; left += 2) posts.push(groundAt(ax + ((bx - ax) * left) / long, ay + ((by - ay) * left) / long));
    left -= long;
    if (left < 1e-9) left += 2; // it stands on the corner already
  });
  assert.equal(posts.length, 8);
  assert.deepEqual(posts[4]!.slice(0, 2), [9, 2]);
  says("2.17", posts[7]![2] + 1.0);
  says("14.04", posts.slice(1).reduce((s, p, i) => s + distance(posts[i]!, p), 0));
});
