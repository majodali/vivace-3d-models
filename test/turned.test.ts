// Turned parts: the tool's own engine, and Manifold, against OpenCascade.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { ball, box, cut, gap, overall, overlap, turned, type V } from "../by-hand/kernel.ts";
import { body, knob, lid } from "../by-hand/keepsake-box.ts";
import { check } from "../src/check.ts";
import type { At } from "../src/engines/engine.ts";
import { manifold } from "../src/engines/manifold.ts";
import { own } from "../src/engines/own.ts";
import { Fraction } from "../src/fraction.ts";
import type { Turn } from "../src/motion.ts";
import { read } from "../src/read.ts";
import { type Box, longs, type Solid, solidOf } from "../src/solids.ts";
import { asSaid } from "../src/tell.ts";

const near = (a: number, b: number, what: string, by = 1e-6) => assert.ok(Math.abs(a - b) < by, `${what}: ${a}, and by hand ${b}`);
const second = await manifold();
const boxes = (box: Box, ...cuts: Box[]): Solid => solidOf([{ do: "start", form: { kind: "box", box } }, ...cuts.map((c) => ({ do: "cut" as const, form: { kind: "box" as const, box: c } }))]);
const aBall = (box: Box): Solid => solidOf([{ do: "start", form: { kind: "ball", box } }]);
const source = readFileSync(new URL("../examples/keepsake-box.3d", import.meta.url), "utf8");
const { models } = read(source);

test("the Keepsake box is as its file says, and as built by hand, at every tenth degree", () => {
  const r = check(models, "Keepsake box", [], { second });
  assert.ok(asSaid(r));
  assert.deepEqual(r.turned, { looks: 200, second: "Manifold" });
  const solid = (n: string) => r.worked!.parts.find((p) => p.part.name === n)!.solid;
  for (let a = 0; a <= 100; a += 10) {
    const turns = r.motion!.turns({ "lid angle": Fraction.of(a) });
    const at = (n: string): At => ({ solid: solid(n), turn: turns(n) });
    for (const [n, byHand] of [["lid", lid(a)], ["knob", knob(a)]] as const) {
      // 16 mm: the knob is in front of the body, and the tool puts the front of it all at 0
      near(own.between(at("body"), at(n)), gap(body, byHand), `${n} at ${a}`, 1e-5);
      near(second.between(at("body"), at(n)), gap(body, byHand), `${n} at ${a}, by Manifold`, 0.01);
      assert.equal(own.into(at("body"), at(n)) > 0, overlap(body, byHand) > 1e-6);
    }
    const o = check(read(source.replace("no parts overlap, at every lid angle", `overall width is 1 mm, at lid angle ${a}°\n    overall depth is 1 mm, at lid angle ${a}°\n    overall height is 1 mm, at lid angle ${a}°`)).models, "Keepsake box");
    const byHand = overall(body, lid(a), knob(a));
    o.mustHold.forEach((c, i) => near(+/is (?:about )?([\d.]+) mm, and not/.exec(c.found)![1]!, byHand[i]!, `overall at ${a}`, 1e-3));
  }
});

test("sixty pairs, turned any way: how far apart they are, and whether they overlap", () => {
  let seed = 5;
  const pick = (from: number, to: number) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
  const f = Fraction.of;
  const boxOf = (at: V, size: V): Box => ({ x: [f(at[0]), f(at[0] + size[0])], y: [f(at[1]), f(at[1] + size[1])], z: [f(at[2]), f(at[2] + size[2])] });
  const exact = (x: number) => new Fraction(BigInt(Math.round(x * 1e15)), 10n ** 15n);
  let apart = 0;
  for (let i = 0; i < 60; i++) {
    const size: V = [pick(20, 80), pick(20, 80), pick(20, 80)];
    const hole: V = [5, 5, 5];
    const inside: V = [size[0] - 10, size[1] - 10, size[2] - 5]; // open at the top
    const a: Solid = boxes(boxOf([0, 0, 0], size), ...(i % 2 ? [boxOf(hole, inside)] : []));
    const aByHand = i % 2 ? cut(box([0, 0, 0], size), box(hole, inside)) : box([0, 0, 0], size);
    const round = i % 5 === 0;
    const [at, long]: [V, V] = [[pick(-30, 60), pick(-30, 60), pick(-10, 80)], round ? [14, 14, 14] : [pick(5, 40), pick(5, 40), pick(5, 40)]];
    const b: Solid = round ? aBall(boxOf(at, long)) : boxes(boxOf(at, long));
    // about x, and then about z
    const [p, q] = [pick(1, 179), pick(1, 179)];
    const [c, s, d, e] = [p, q].flatMap((x) => [Math.cos((x * Math.PI) / 180), Math.sin((x * Math.PI) / 180)]) as [number, number, number, number];
    const m = [[d, -e * c, e * s], [e, d * c, -d * s], [0, s, c]].map((row) => row.map(exact));
    const o = at.map((v, k) => v + long[k]! / 2) as V; // about its own middle
    const turn: Turn = { m, t: o.map((v, k) => exact(v).sub(m[k]!.reduce((t, w, n) => t.add(w.mul(exact(o[n]!))), Fraction.zero))) };
    const start = round ? ball(14, [at[0] + 7, at[1] + 7, at[2] + 7]) : box(at, long);
    const bByHand = turned(turned(start, p, o, [1, 0, 0]), q, o, [0, 0, 1]);
    const [x, y]: [At, At] = [{ solid: a, turn: undefined }, { solid: b, turn }];
    const shared = overlap(aByHand, bByHand);
    const away = gap(aByHand, bByHand);
    for (const engine of [own, second]) {
      assert.equal(engine.into(x, y) > 0, shared > 1e-6, `${engine.name}, pair ${i}: ${shared} mm3 is shared`);
      if (shared <= 1e-6) (apart++, near(engine.between(x, y), away, `${engine.name}, pair ${i}`, round ? 0.01 : 1e-5));
      assert.equal(engine.into(x, y) > 0, engine.into(y, x) > 0, "either way round");
    }
  }
  assert.ok(apart > 30 && apart < 100, `${apart} of the 120 were apart, which tries only one side`);
});

test("a second engine that does not agree is told of", () => {
  const r = check(models, "Keepsake box", [], { second: { ...second, into: () => Infinity } });
  assert.equal(r.verdict, "not sound");
  assert.match(r.problems[0]!.text, /^At lid angle 1°, the tool's own engine and Manifold do not agree on whether body and lid overlap/);
});

test("quarter turns are exact", () => {
  const r = check(models, "Keepsake box");
  const turns = r.motion!.turns({ "lid angle": Fraction.of(90) });
  assert.ok(turns("lid")!.m.flat().every((x) => x.isWhole()));
  assert.equal(turns("knob"), turns("lid"), "what is fixed goes along");
  assert.equal(turns("body"), undefined);
  assert.deepEqual(longs(r.worked!.overall).map((l) => l.toNumber()), [218, 154, 101.5]);
});

test("how deep is the way out, after a quarter turn as at any other angle", () => {
  const f = Fraction.of;
  const boxOf = (at: V, size: V): Solid => boxes({ x: [f(at[0]), f(at[0] + size[0])], y: [f(at[1]), f(at[1] + size[1])], z: [f(at[2]), f(at[2] + size[2])] });
  const block = boxOf([0, 0, 0], [100, 100, 100]);
  const board = boxOf([20, 20, 90], [4, 40, 60]); // 4 thick, 10 deep in the block
  const about = (degrees: number): Turn => { // about z through the middle of the block
    const [c, s] = [Math.cos((degrees * Math.PI) / 180), Math.sin((degrees * Math.PI) / 180)].map((x) => new Fraction(BigInt(Math.round(x * 1e15)), 10n ** 15n)) as [Fraction, Fraction];
    const m = [[c, s.neg(), Fraction.zero], [s, c, Fraction.zero], [Fraction.zero, Fraction.zero, Fraction.one]];
    return { m, t: [f(50).sub(f(50).mul(c)).add(f(50).mul(s)), f(50).sub(f(50).mul(s)).sub(f(50).mul(c)), Fraction.zero] };
  };
  for (const a of [0, 30, 90, 180]) near(own.into({ solid: block, turn: undefined }, { solid: board, turn: about(a) }), 10, `at ${a}`);
});

test("a quarter turn does not change how deep a thing is in a hollow one", () => {
  const f = Fraction.of;
  const boxOf = (at: V, size: V) => ({ x: [f(at[0]), f(at[0] + size[0])], y: [f(at[1]), f(at[1] + size[1])], z: [f(at[2]), f(at[2] + size[2])] }) as Solid["box"];
  const hollow: Solid = boxes(boxOf([0, 0, 0], [40, 40, 40]), boxOf([7, 4, 5], [26, 32, 35]));
  const things: Solid[] = [boxes(boxOf([-3, -3, 10], [12, 12, 12])), aBall(boxOf([1, 1, 10], [4, 4, 4]))];
  const zero = Fraction.zero;
  const quarter: Turn = { m: [[zero, f(-1), zero], [f(1), zero, zero], [zero, zero, f(1)]], t: [f(100), zero, zero] };
  for (const thing of things) {
    const here = own.into({ solid: hollow, turn: undefined }, { solid: thing, turn: undefined });
    assert.ok(here > 0);
    near(own.into({ solid: hollow, turn: quarter }, { solid: thing, turn: { ...quarter } }), here, "both turned");
  }
});
