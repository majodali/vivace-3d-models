// The search over all angles together (src/sweep.ts), against looking at many angles one after another with the
// tool's engine, and against sums done by hand.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../src/check.ts";
import { manifold } from "../src/engines/manifold.ts";
import { own } from "../src/engines/own.ts";
import { Fraction } from "../src/fraction.ts";
import { roundTurned } from "../src/motion.ts";
import { read } from "../src/read.ts";
import { longs } from "../src/solids.ts";
import { sweepOf } from "../src/sweep.ts";

const second = await manifold();
const exact = (x: number) => new Fraction(BigInt(Math.round(x * 1e8)), 100_000_000n);
function setUp(source: string) {
  const f = read(source);
  assert.deepEqual(f.problems, []);
  const r = check(f.models, f.models[0]!.name);
  assert.ok(r.motion, r.problems.map((p) => p.text).join());
  const { motion } = r;
  const solid = (n: string) => r.worked!.parts.find((p) => p.part.name === n)!.solid;
  const turns = (at: Record<string, number>) => motion.turns(Object.fromEntries(Object.entries(at).map(([n, a]) => [n, exact(a)])));
  const ask = (what: "into" | "between", a: string, b: string, at: Record<string, number>) => { const t = turns(at); return own[what]({ solid: solid(a), turn: t(a) }, { solid: solid(b), turn: t(b) }); };
  const whole = (at: Record<string, number>) => { const t = turns(at); return longs(roundTurned(r.worked!.parts.map((p) => ({ solid: p.solid, turn: t(p.part.name) })))).map((l) => l.toNumber()); };
  return { r, sweep: sweepOf(r.worked!, motion), ask, whole, hinges: motion.hinges.map((h) => ({ called: h.called, to: h.to.toNumber() })), parts: r.worked!.parts.map((p) => p.part.name) };
}

/** A chain of parts, each hinged to the one before about an edge that lies any way. */
function chain(pick: (from: number, to: number) => number): string {
  const edges = [["left back", "right", "to the front"], ["left front", "right", "to the back"], ["top back", "front", "up"], ["bottom front", "back", "up"], ["right back", "left", "to the front"], ["left top", "right", "up"]];
  const out = ["model Chain"];
  const many = pick(2, 4);
  for (let i = 1; i <= many; i++) {
    const ball = i === many && pick(0, 2) === 0;
    const size = [pick(12, 40), pick(12, 40), pick(12, 40)];
    out.push(ball ? `  part p${i}: a ball, ${size[0]} mm across` : `  part p${i}: a box, ${size[0]} mm wide, ${size[1]} mm deep, ${size[2]} mm high`);
    if (!ball && pick(0, 2) === 0) out.push(`    cut c${i}: a box, ${size[0]! - 8} mm wide, ${size[1]! - 6} mm deep, 30 mm high`, `      it is centred on p${i}, left to right and front to back`, `      its bottom is 4 mm above p${i}'s bottom`);
    if (i === 1) continue;
    const [edge, side, way] = edges[pick(0, edges.length - 1)]!;
    out.push(`    its left is ${pick(-1, 3) * 5} mm right of p${i - 1}'s right`, `    its back is ${pick(0, 20)} mm behind p${i - 1}'s front`, `    its bottom is ${pick(-20, 20)} mm above p${i - 1}'s bottom`.replace(/-(\d+) mm above/, "$1 mm below"),
      `    hinged to p${i - 1}: about its ${edge} edge, its ${side} moving ${way}`, `      called q${i}, from ${pick(0, 2) ? 0 : -45}° to ${pick(1, 12) * 15}°`);
  }
  return out.join("\n").replaceAll("-5 mm right", "5 mm left") + "\n";
}

test("on chains made at random, nothing found at any of many angles is worse", () => {
  let seed = 11;
  const pick = (from: number, to: number) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
  const count = { deep: 0, clear: 0, near: 0, far: 0, whole: 0, givenUp: 0 };
  for (let k = 0; k < 40; k++) {
    const { sweep, ask, whole, hinges, parts } = setUp(chain(pick));
    const names = hinges.map((h) => h.called);
    const tries = Array.from({ length: 120 }, (_, i) => Object.fromEntries(hinges.map((h) => [h.called, i % 5 ? (pick(0, 1000) / 1000) * h.to : pick(0, 1) * h.to])));
    const a = parts[pick(0, parts.length - 2)]!;
    const b = parts.at(-1)!;
    const least = sweep.close + sweep.fine;
    for (const goal of (["deepest", "nearest", "farthest"] as const).filter((g, i) => g === "deepest" || k % 4 === i)) {
      const found = sweep.pair(goal, a, b, names)!;
      const measure = (at: Record<string, number>) => (goal === "deepest" ? ask("into", a, b, at) : ask("between", a, b, at) * (goal === "nearest" ? -1 : 1));
      // it is there, by the engine that turns parts in another way
      if (goal !== "deepest" || found.value) assert.ok(Math.abs(measure(found.at) - found.value) < least, `${k}, ${goal}: ${measure(found.at)}, and it says ${found.value}`);
      const worst = Math.max(...tries.map(measure));
      const most = found.most ?? found.value;
      assert.ok(worst <= most + least, `${k}, ${goal}: ${worst} was found, and it says at most ${most}`);
      if (found.most !== undefined) count.givenUp++;
      count[goal === "deepest" ? (found.value ? "deep" : "clear") : goal === "nearest" ? "near" : "far"]++;
    }
    if (k % 4 === 3)
      for (const [axis, sign] of [[0, 1], [1, -1], [2, 1]] as const) {
        const found = sweep.overall([[axis, sign]], names);
        assert.ok(Math.abs(whole(found.at)[axis]! * sign - found.value) < least);
        assert.ok(Math.max(...tries.slice(0, 30).map((t) => whole(t)[axis]! * sign)) <= (found.most ?? found.value) + least);
        if (found.most !== undefined) count.givenUp++;
        count.whole++;
      }
  }
  assert.ok(count.deep > 8 && count.clear > 8 && count.givenUp < 12, JSON.stringify(count));
});

const cabinet = readFileSync(new URL("../trials/comparison-2/answers/3d-larger-1/final/wall-cabinet.3d", import.meta.url), "utf8");
const screen = readFileSync(new URL("../trials/comparison-2/answers/3d-larger-1/final/screen.3d", import.meta.url), "utf8");
/** Asks only this, and gives what was found, or why it cannot be read. */
function asked(source: string, ...lines: string[]) {
  const f = read(`${source.replace(/\n  must hold:\n(?: {4}.*\n)*/, "\n").replace(/\n  expect:[\s\S]*$/, "\n")}\n  must hold:\n${lines.map((l) => `    ${l}\n`).join("")}`);
  assert.deepEqual(f.problems, []);
  const r = check(f.models, f.models[0]!.name, [], { second });
  return { r, told: r.mustHold.length ? r.mustHold.map((c) => `${c.holds ? "yes" : "NO"}: ${c.found}`) : r.problems.map((p) => p.text) };
}

test("the doors and the screen of comparison 2, all angles together", () => {
  // by hand: the door's back corner is 2 mm behind its hinge and is carried 2 sin 20° into the body, at 110°
  assert.ok(Math.abs(2 * Math.sin((20 * Math.PI) / 180) - 0.684) < 0.0001);
  assert.deepEqual(asked(cabinet, "no parts overlap, at every left angle and right angle").told,
    ["NO: body and left door overlap from left angle 90.1° to 110°, by about 0.684 mm at the worst; body and right door overlap from right angle 90.1° to 110°, by about 0.684 mm at the worst"]);
  const all = asked(screen, "no parts overlap, at every angle 1, angle 2 and angle 3", "at every angle 1, angle 2 and angle 3, overall depth is at most 1.6 m");
  assert.deepEqual(all.told, [
    "NO: post and panel 3 overlap at angle 2 180°, with the rest at 0°, by 30 mm at the worst; panel 1 and knob overlap at angle 3 180°, with angle 2 at 0°, by 5 mm at the worst",
    "NO: at angle 1 90°, angle 2 3.4° and angle 3 5.1°, overall depth is about 1601.115 mm, and must be at most 1.6 m"]);
  assert.equal(all.r.turned!.second, "Manifold");
});

/** Two flaps on a floor, 100 mm apart, that turn towards each other. Each is 60 mm high, so neither does harm alone. */
const flaps = `model Flaps
  part floor: a box, 400 mm wide, 100 mm deep, 10 mm high
  part one: a box, 10 mm wide, 100 mm deep, 60 mm high
    its bottom touches the floor's top
    its front is level with the floor's
    its left is 100 mm right of the floor's left
    hinged to the floor: about its right bottom edge, its top moving to the right
      called first, from 0° to 80°
  part two: a box, 10 mm wide, 100 mm deep, 60 mm high
    its bottom touches the floor's top
    its front is level with the floor's
    its left is 100 mm right of one's right
    hinged to the floor: about its left bottom edge, its top moving to the left
      called second, from 0° to 80°
`;
test("a collision that needs both hinges turned is found, and is not there with either alone", () => {
  assert.deepEqual(asked(flaps, "no parts overlap, at every first", "no parts overlap, at every second").told, ["yes: none do, at any angle from 0° to 80°", "yes: none do, at any angle from 0° to 80°"]);
  const { told } = asked(flaps, "no parts overlap, at every first and second");
  assert.match(told[0]!, /^NO: one and two overlap at first [\d.]+° and second [\d.]+°, by (about )?[\d.]+ mm at the worst$/);
});

test("what happens only between two whole degrees is found", () => {
  // seen from the hinge, the pin is between atan(69.9 / 71.1) = 44.51° and atan(70.4 / 70.6) = 44.92°, and 99.7 mm away
  const pin = `model Pin
  part floor: a box, 300 mm wide, 100 mm deep, 10 mm high
  part flap: a box, 100 mm wide, 100 mm deep, 0.001 mm high
    its bottom touches the floor's top
    its left and front are level with the floor's
    hinged to the floor: about its left bottom edge, its right moving up
      called lift, from 0° to 90°
  part pin: a box, 0.5 mm wide, 10 mm deep, 0.5 mm high
    its left is 70.6 mm right of the floor's left
    its bottom is 69.9 mm above the floor's top
    it is centred on the floor, front to back
`;
  const { r, told } = asked(pin, "no parts overlap, at every lift");
  assert.match(told[0]!, /^NO: flap and pin overlap from lift 44.6° to 44.9°, by about 0.35\d mm at the worst$/);
  assert.equal(r.verdict, "not sound");
});

test("the least and the most over all angles, and a distance that is to stay as it is", () => {
  assert.deepEqual(asked(cabinet, "the left handle is at least 20 mm from the right handle, at every left angle and right angle", "the left door is 0 mm from the body, at every left angle", "the left handle is at most 1 m from the right handle, at every left angle and right angle").told, [
    "yes: with both at 0°, left handle is 83 mm from right handle, which is the least with left angle anywhere from 0° to 110° and right angle anywhere from 0° to 110°",
    "yes: at left angle 0°, left door is 0 mm from body, which is the most at any angle from 0° to 110°",
    "NO: at left angle 110° and right angle 110°, left handle is about 1065.481 mm from right handle, and must be at most 1 m"]);
});

const near = `model Chain
  part p1: a box, 29 mm wide, 37 mm deep, 27 mm high
  part p2: a box, 25 mm wide, 12 mm deep, 26 mm high
    cut c2: a box, 17 mm wide, 6 mm deep, 30 mm high
      it is centred on p2, left to right and front to back
      its bottom is 4 mm above p2's bottom
    its left is 10 mm right of p1's right
    its back is 19 mm behind p1's front
    its bottom is 15 mm above p1's bottom
    hinged to p1: about its left front edge, its right moving to the back
      called q2, from 0° to 90°
  part p3: a box, 13 mm wide, 12 mm deep, 36 mm high
    its left is 5 mm left of p2's right
    its back is 8 mm behind p2's front
    its bottom is 2 mm above p2's bottom
    hinged to p2: about its bottom front edge, its back moving up
      called q3, from 0° to 45°
  part p4: a box, 15 mm wide, 21 mm deep, 20 mm high
    cut c4: a box, 7 mm wide, 15 mm deep, 30 mm high
      it is centred on p4, left to right and front to back
      its bottom is 4 mm above p4's bottom
    its left is 5 mm left of p3's right
    its back is 18 mm behind p3's front
    its bottom is 10 mm above p3's bottom
    hinged to p3: about its right back edge, its left moving to the front
      called q4, from -45° to 75°
`;
test("what could not be settled is told, and does not hold", () => {
  // four boxes at random, of which the last can come to just touching the first
  const { r, told } = asked(near, "no parts overlap, at every q2, q3 and q4");
  assert.match(told[0]!, /whether p1 and p4 overlap could not be settled in \d+ looks\. If they do, it is by no more than about 0\.0002 mm/);
  assert.equal(r.verdict, "not sound");
});

test("how several hinges can be named, and how they cannot", () => {
  const say = (l: string) => asked(cabinet, l).told[0]!;
  const first = say("no parts overlap, at every left angle and right angle");
  for (const l of ["at every left angle and right angle, no parts overlap", "no parts overlap, at every right angle and left angle"]) assert.equal(say(l), first);
  assert.match(asked(screen, "no parts overlap, at every angle 1 and angle 2 and angle 3").told[0]!, /^NO: post and panel 3/);
  for (const [l, why] of [
    ["no parts overlap, at left angle and right angle", `This does not say at which angles. Say "at every left angle and right angle".`],
    ["no parts overlap, at every left angle and every right angle", `"every" is said once, for all of them: "at every left angle and right angle".`],
    ["at every right angle, left angle, no parts overlap", `"right angle, left angle" needs "and" before the last: "at every right angle and left angle".`],
    ["no parts overlap, at every left angle and left angle", "left angle is said twice."],
    ["no parts overlap, at every left angle and rihgt angle", `There is no hinge angle called "rihgt angle". Is it "right angle" that is meant?`],
    ["no parts overlap, at every left angle 90°", `Say "at every left angle" or "at left angle 90°", and not both.`],
    ["no parts overlap, at every left angle and right angle 90°", `This version tests one hinge at an angle that is given, as in "at left angle 90°", or every angle of several, as in "at every left angle and right angle".`],
  ] as const) assert.equal(say(l), why);
});
