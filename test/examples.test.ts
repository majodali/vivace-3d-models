// The prototype's answers against the same models built by hand on OpenCascade, which
// shares no code with it.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { armchair } from "../by-hand/armchair.ts";
import { bookshelf } from "../by-hand/bookshelf.ts";
import { mass, overlap, type Solid } from "../by-hand/kernel.ts";
import { check, type Report } from "../src/check.ts";
import { read } from "../src/read.ts";
import { asSaid } from "../src/tell.ts";
import { readAmount } from "../src/units.ts";
import { axes } from "../src/work.ts";

const file = (name: string) => {
  const f = read(readFileSync(new URL(`../examples/${name}.3d`, import.meta.url), "utf8"));
  assert.deepEqual(f.problems, []);
  return f.models;
};
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < 1e-6, `${what}: ${a}, and by hand ${b}`);

function sameAs(r: Report, solids: Record<string, Solid>) {
  assert.deepEqual(r.worked!.parts.map((p) => p.part.name).sort(), Object.keys(solids).sort());
  for (const { part, box } of r.worked!.parts) {
    const byHand = solids[part.name]!.boundingBox.bounds;
    axes.forEach((x, i) => ([0, 1] as const).forEach((k) => near(box[x][k].toNumber(), byHand[k][i]!, `${part.name}, ${x}`)));
  }
}

test("Bookshelf and Low bookshelf are as their file says, and as built by hand", () => {
  const models = file("bookshelf");
  for (const [name, sizes] of [["Bookshelf", {}], ["Low bookshelf", { height: 900, shelves: 3 }]] as const) {
    const r = check(models, name);
    assert.ok(asSaid(r));
    const { parts } = bookshelf(sizes);
    sameAs(r, Object.fromEntries(parts.map((p) => [p.name, p.solid])));
    near(r.mass!.toNumber(), mass(parts.map((p) => [p.solid, 500])).kg, "mass");
  }
});

test("Armchair: the pocket is on the sitter's left, which is the other side as you face it", () => {
  const r = check(file("armchair"), "Armchair");
  assert.ok(asSaid(r));
  sameAs(r, armchair);
  const [facing] = file("armchair");
  facing!.left = "as you face it";
  const mirrored = check([facing!], "Armchair");
  assert.ok(asSaid(mirrored), "nothing in the model can tell the one from the other");
  const at = (x: Report) => x.worked!.parts.find((p) => p.part.name === "book pocket")!.box.x[0].toNumber();
  assert.equal(at(r), 750);
  assert.equal(at(mirrored), 0);
});

test("a hundred other bookshelves, each as built by hand, overlaps and all", () => {
  const models = file("bookshelf");
  let seed = 7;
  const pick = (from: number, to: number) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
  let sound = 0;
  for (let i = 0; i < 100; i++) {
    const s = { width: pick(100, 1200), height: pick(300, 2400), depth: pick(100, 500), board: pick(6, 40), plinth: pick(1, 200), shelves: pick(2, 9) };
    const changes = Object.entries(s).map(([size, v]) => ({ size, to: readAmount(size === "shelves" ? [`${v}`] : [`${v}`, "mm"])!, at: 0 }));
    const r = check(models, "Bookshelf", changes);
    const { gap, parts } = bookshelf(s);
    near(r.worked!.sizes.find((x) => x.name === "gap")!.value.toNumber(), gap, "gap");
    sameAs(r, Object.fromEntries(parts.map((p) => [p.name, p.solid])));
    const holds = gap >= 250 && s.width <= 900;
    assert.equal(r.verdict, holds ? "sound" : "not sound", JSON.stringify(s));
    if (holds) sound++;
    const said = r.problems.some((p) => /overlap|would be/.test(p.text));
    const clash = gap <= 0 || (i < 25 && parts.some((a, k) => parts.slice(k + 1).some((b) => overlap(a.solid, b.solid) > 1e-6)));
    if (i < 25 || clash) assert.equal(said, clash, JSON.stringify(s));
  }
  assert.ok(sound > 10 && sound < 90, `${sound} of them were sound, which tries only one side`);
});
