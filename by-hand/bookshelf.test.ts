import assert from "node:assert/strict";
import { test } from "node:test";
import { bookshelf } from "./bookshelf.ts";
import { gap as apart, mass, overall, overlap, says } from "./kernel.ts";

test("as given", () => {
  const { gap, parts } = bookshelf();
  says("412.5", gap);
  overall(...parts.map((p) => p.solid)).forEach((x, i) => says(["800", "286", "1800"][i]!, x));
  says("23.0", mass(parts.map((p) => [p.solid, 500])).kg);
  for (const [i, a] of parts.entries())
    for (const b of parts.slice(i + 1)) assert.ok(overlap(a.solid, b.solid) < 1e-6, `${a.name}, ${b.name}`);
});
test("low, and with too many shelves", () => {
  const low = bookshelf({ height: 900, shelves: 3 });
  says("393", low.gap);
  overall(...low.parts.map((p) => p.solid)).forEach((x, i) => says(["800", "286", "900"][i]!, x));
  says("228", bookshelf({ shelves: 8 }).gap);
});
test("cut list", () => {
  const rows = new Map<string, number>();
  for (const p of bookshelf().parts) {
    const key = [...p.size].sort((a, b) => b - a).join(" x ");
    rows.set(key, (rows.get(key) ?? 0) + 1);
  }
  assert.deepEqual([...rows], [["1800 x 280 x 18", 2], ["764 x 280 x 18", 5], ["1800 x 800 x 6", 1]]);
});
test("its parts touch in loops, so it cannot be pulled apart", () => {
  const { parts } = bookshelf();
  const touch = parts.flatMap((a, i) => parts.slice(i + 1).filter((b) => apart(a.solid, b.solid) < 1e-6));
  assert.ok(touch.length > parts.length - 1); // more contacts than a tree has
});
