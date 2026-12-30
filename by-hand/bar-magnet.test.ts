import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";

type P = { x: number; z: number; strength: number };
const lines = new Map<string, P[]>();
for (const row of readFileSync(new URL("../examples/bar-magnet-field.csv", import.meta.url), "utf8").trim().split("\n").slice(1)) {
  const [line, x, , z, strength] = row.split(",");
  lines.set(line!, [...(lines.get(line!) ?? []), { x: +x!, z: +z!, strength: +strength! }]);
}
const inside = (p: P) => Math.abs(p.x) <= 10 && Math.abs(p.z) <= 30;

test("eight lines, each crossing the surface twice", () => {
  assert.equal(lines.size, 8);
  for (const [name, ps] of lines)
    assert.equal(ps.slice(1).filter((p, i) => inside(p) !== inside(ps[i]!)).length, 2, `line ${name}`);
});
test("no line meets another outside the magnet", () => {
  const side = (a: P, b: P, c: P) => (b.x - a.x) * (c.z - a.z) - (b.z - a.z) * (c.x - a.x);
  const cross = (a: P, b: P, c: P, d: P) => side(a, b, c) * side(a, b, d) <= 0 && side(c, d, a) * side(c, d, b) <= 0;
  const all = [...lines.values()].map((ps) => ps.slice(1).map((p, i) => [ps[i]!, p] as const).filter(([a, b]) => !inside(a) && !inside(b)));
  for (const [i, one] of all.entries()) for (const other of all.slice(i + 1))
    for (const [a, b] of one) for (const [c, d] of other) assert.ok(!cross(a, b, c, d));
});
test("outside, strength is most at the top", () => {
  const strongest = [...lines.values()].flat().filter((p) => !inside(p)).sort((a, b) => b.strength - a.strength)[0]!;
  assert.ok(strongest.z > 30 && Math.abs(strongest.x) <= 10);
});
