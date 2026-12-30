// The Keepsake box with one thing changed at a time: cuts, balls, hinges and checks at an
// angle. What the tool then says is pinned.

import assert from "node:assert/strict";
import { spawnSync } from "node:child_process";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { area } from "../by-hand/kernel.ts";
import { body } from "../by-hand/keepsake-box.ts";
import { check } from "../src/check.ts";
import { read } from "../src/read.ts";
import { lines } from "../src/tell.ts";
import { skin } from "../src/view/skin.ts";

const box = readFileSync(new URL("../examples/keepsake-box.3d", import.meta.url), "utf8").replace(/\n  expect:[\s\S]*$/, "\n");
function told(source: string): string[] {
  const f = read(source);
  if (f.problems.length) return f.problems.map((p) => p.text + lines(p.at));
  const r = check(f.models, f.models[0]!.name);
  return [r.verdict, ...r.problems.map((p) => p.text + lines(p.at)), ...r.mustHold.filter((c) => c.holds).map((c) => `yes: ${c.found}`)];
}
const must = (...asked: string[]) => box.replace("  must hold:\n    no parts overlap, at every lid angle\n", `  must hold:\n${asked.map((l) => `    ${l}\n`).join("")}`);
/** With another part, before what must hold. */
const and = (source: string, ...part: string[]) => source.replace("  must hold:", `${part.map((l) => `  ${l}\n`).join("")}\n  must hold:`);
const shelf = (above: number, ...more: string[]) => ["part shelf: a box, 300 mm wide, 200 mm deep, 20 mm high", `  its bottom is ${above} mm above the lid's top`, "  its back is level with the body's back", "  it is centred on the body, left to right", ...more];

const cases: Record<string, [what: string, source: string, told: string[]][]> = {
  "what is asked at an angle": [
    ["as it is", box, ["sound", "yes: none do, at any angle from 0° to 100°"]],
    ["the knob is linked by being fixed", must("no parts float"), ["sound", "yes: none do"]],
    ["a shelf in the way", and(box, ...shelf(100, "  fixed to the body")), ["not sound",
      "lid and shelf overlap from lid angle 48.3° to 89.9°, by about 27.712 mm at the worst; knob and shelf overlap from lid angle 42° to 67.9°, by 18 mm at the worst. [line 34]"]],
    ["how near it comes", and(must("the lid is at least 5 mm from the shelf, at every lid angle", "at every lid angle, the lid is at least 100 mm from the shelf", "the knob is at least 70 mm from the shelf, at lid angle 90°"), ...shelf(200, "  fixed to the body")), ["not sound",
      "at lid angle 86.3°, lid is about 70.707 mm from shelf, and must be at least 100 mm, and it fails from lid angle 48.3° to 100°. [line 35]",
      "knob is about 55.161 mm from shelf, and must be at least 70 mm. [line 36]",
      "yes: at lid angle 86.3°, lid is about 70.707 mm from shelf, which is the least at any angle from 0° to 100°"]],
    ["how high it goes", must("overall height is at most 245 mm, at every lid angle"), ["sound", "yes: at lid angle 88.2°, overall height is about 243.069 mm, which is the most at any angle from 0° to 100°"]],
    ["no such angle", box.replace("every lid angle", "every lid angel"), ["cannot be read", `There is no hinge angle called "lid angel". Is it "lid angle" that is meant? [line 28]`]],
    ["further than it goes", must("no parts overlap, at lid angle 120°"), ["cannot be read", "lid angle goes from 0° to 100°, so it is never 120°. [line 28]"]],
    ["at no angle in particular", must("no parts overlap, at lid angle"), ["cannot be read", `This does not say at which angle. Say "at lid angle 90°", or "at every lid angle". [line 28]`]],
    ["a side, which turns", must("the knob's front is behind the body's front, at lid angle 90°"), ["cannot be read", `At an angle, this version tests "no parts overlap", "A is at least 5 mm from B", and the overall size. Sides turn with their parts, so to compare them needs more. [line 28]`]],
    ["a relation at an angle", box.replace("    fixed to the lid", "    fixed to the lid\n    its top is level with the body's top, at lid angle 90°"), ["cannot be read", `Relations say where things are with every hinge at 0°. Put this under "must hold:" to have it tested at an angle. [line 26]`]],
  ],
  "hinges": [
    ["the wrong way", box.replace("moving up", "moving down"), ["not sound", "body and lid overlap from lid angle 0.1° to 100°, by about 42.279 mm at the worst; body and knob overlap from lid angle 3.6° to 43.3°, by 12.5 mm at the worst. [line 28]"]],
    ["about an edge it cannot rise from", box.replace("top back edge", "top front edge"), ["not sound", "lid's front does not start to move up when it turns about body's top front edge. [line 20]"]],
    ["no edge", box.replace("top back edge", "top bottom edge"), ["A top and a bottom do not meet in an edge. [line 20]"]],
    ["nobody's edge", box.replace("the body's top back edge", "the top back edge"), [`"the top back edge" does not say whose edge it is. Say "the body's top back edge", or "its top back edge". [line 20]`]],
    ["front for to the front", box.replace("its front moving up", "its top moving front"), [`A side moves "to the front": write "hinged to the body: about the body's top back edge, its top moving to the front". [line 20]`]],
    ["not called anything", box.replace(/      called.*\n/, ""), [`A hinge needs one line beneath it, with what its angle is called and how far it goes: "called lid angle, from 0° to 100°". [line 20]`]],
    ["never at 0°", box.replace("from 0° to", "from 10° to"), ["The relations say where a part is at 0°, so a hinge goes from 0° or less to 0° or more. [line 21]"]],
    ["to nobody", box.replace("hinged to the body", "hinged to the boddy"), ["cannot be read", `There is no part called "boddy". Is it "body" that is meant? [line 20]`]],
    ["round in a circle", box.replace("  part body: a box\n", "  part body: a box\n    fixed to the knob\n"), ["cannot be read", "body, knob, lid: each goes with the next, and the last with the first. One of them has to stay where it is. [lines 13, 26, 21]"]],
    ["fixed twice", box.replace("    fixed to the lid\n", "    fixed to the lid\n    fixed to the body\n"), ["cannot be read", "knob is fixed or hinged more than once. What it moves with is said once. [lines 25, 26]"]],
    ["against what moves, and not said what it goes with", box.replace("    fixed to the lid\n", ""), ["cannot be read", `knob is placed against lid, which moves. Say beneath knob what it goes with: "fixed to the lid", or "fixed to" something that stays. [line 24]`]],
  ],
  "cuts and balls": [
    ["a tray in the hollow", and(must("no parts float", "the tray is 60 mm from the lid", "the hollow's volume is at least 1900 cm3"), "part tray: a box, 100 mm wide, 100 mm deep, 20 mm high", "  its bottom touches the hollow's bottom", "  its left touches the hollow's left", "  it is centred on the hollow, front to back"),
      ["sound", "yes: none do", "yes: tray is 60 mm from lid", "yes: hollow's volume is 1920 cm3"]],
    ["a tray through the floor", and(box, "part tray: a box, 100 mm wide, 100 mm deep, 20 mm high", "  its bottom is 4 mm below the hollow's bottom", "  its left touches the hollow's left", "  it is centred on the hollow, front to back"),
      ["not sound", "body and tray overlap, by 100 mm x 100 mm x 4 mm. [lines 12, 27]"]],
    ["touching the wrong side of a hollow", and(box, "part tray: a box, 100 mm wide, 100 mm deep, 20 mm high", "  its bottom touches the hollow's top"), ["cannot be read", `"its bottom touches the hollow's top" cannot be read: hollow is cut away, so what stands in it touches its top with a top, and not with a bottom. [line 28]`]],
    ["all of it cut away", box.replace("it is wall thickness inside", "it is wall thickness outside"), ["not sound", "Nothing is left of body, once hollow is cut from it. [lines 12, 13]"]],
    ["a round hole", box.replace("cut hollow: a box, inside width wide, inside depth deep, inside height high", "cut hollow: a ball, 16 mm across"), ["cannot be read", "This version turns only what is made of boxes, and whole balls, and looks for overlap only with those. body is partly round. [lines 20, 12]"]],
    ["a wide ball", box.replace("16 mm across", "16 mm wide"), [`"16 mm wide" does not say how big the ball is, as "16 mm across" does. [line 23]`]],
    ["a box against a middle", box.replace("its bottom touches the body's top", "it touches the middle of the body's top"), ["cannot be read", `"it touches the middle of the body's top" cannot be read: lid is a box, so more than one of its places could be there. Say which side touches, and what it is centred on. [line 18]`]],
    ["a knob where there is a hole", and(box, "part pea: a ball, 6 mm across", "  it touches the middle of the body's top", "  fixed to the body"), ["not sound", "pea touches the middle of the body's top: there is nothing there to touch. [line 28]", "lid and pea overlap, 6 mm deep. [lines 17, 27]", "lid and pea overlap from lid angle 0° to 4.9°, by 6 mm at the worst. [line 32]"]],
  ],
};
for (const [about, all] of Object.entries(cases))
  test(about, async (t) => {
    for (const [what, source, expected] of all)
      await t.test(what, () => {
        assert.notEqual(source, box.replace("no parts overlap, at every lid angle", ""));
        if (what !== "as it is") assert.notEqual(source, box, "the change was made");
        assert.deepEqual(told(source), expected);
      });
  });

test("a row of cuts in each of a row of parts, and a hinge on each", () => {
  const r = check(read(`model Racks
  sizes:
    slots: 3
  part rack {n}, for n from 1 to 2: a box, 100 mm wide, 20 mm deep, 50 mm high
    cut slot {n} {m}, for m from 1 to slots: a box, 10 mm wide, 20 mm deep, 30 mm high
      its top is level with rack {n}'s top
      its front is level with rack {n}'s front
  part door {n}, for n from 1 to 2: a box, 100 mm wide, 5 mm deep, 50 mm high
    its back touches rack {n}'s front
    its left and bottom are level with rack {n}'s
    hinged to rack {n}: about its left back edge, its right moving to the front
      called angle {n}, from 0° to 90°
  relations:
    rack 1 is centred on rack 2, front to back and up and down
    rack 2's left is 200 mm right of rack 1's right
    slot 1 1's left is 10 mm right of rack 1's left
    slot 2 1's left is 10 mm right of rack 2's left
    slot 1 {m}'s left is 20 mm right of slot 1 {m - 1}'s right, for m from 2 to slots
    slot 2 {m}'s left is 20 mm right of slot 2 {m - 1}'s right, for m from 2 to slots
  must hold:
    rack {n}'s volume is 82 cm3, for n from 1 to 2
    no parts overlap, at every angle {n}, for n from 1 to 2
    overall depth is 120 mm, at angle 2 90°
`).models, "Racks");
  assert.deepEqual([r.verdict, r.problems.map((p) => p.text)], ["sound", []]);
  assert.equal(r.mustHold.length, 5);
});

test("what is drawn of the body has the area that OpenCascade gives it, and faces outward", () => {
  const solid = check(read(box).models, "Keepsake box").worked!.parts[0]!.solid;
  const all = skin(solid);
  let [square, inside] = [0, 0];
  for (let i = 0; i < all.length; i += 3) {
    const [a, b, c] = all.slice(i, i + 3) as number[][] as [number[], number[], number[]];
    const [u, v] = [b, c].map((p) => p.map((x, k) => x - a[k]!)) as [number[], number[]];
    const n = [u[1]! * v[2]! - u[2]! * v[1]!, u[2]! * v[0]! - u[0]! * v[2]!, u[0]! * v[1]! - u[1]! * v[0]!];
    square += Math.hypot(...n) / 2;
    inside += n.reduce((t, x, k) => t + x * a[k]!, 0) / 6;
  }
  assert.ok(Math.abs(square - area(body)) < 1e-6, `${square}, and by hand ${area(body)}`);
  assert.ok(Math.abs(inside - 757476) < 1e-6, `the triangles hold ${inside} mm3`);
});

test("with --at, what is told is where everything is once it has turned", () => {
  const at = (file: string, ...asked: string[]) => {
    const r = spawnSync(process.execPath, ["src/cli.ts", "check", file, ...asked.flatMap((a) => ["--at", a])], { cwd: fileURLToPath(new URL("..", import.meta.url)), encoding: "utf8" });
    return { code: r.status, text: r.stdout + r.stderr };
  };
  const open = at("examples/keepsake-box.3d", "lid angle 90°");
  assert.equal(open.code, 0);
  assert.equal(/\nAt [\s\S]*?\n\n/.exec(open.text)![0].trim(), `At lid angle 90°
  overall: 218 mm wide, 150.5 mm deep, 243 mm high
  body: 218 mm wide, 138 mm deep, 89 mm high; 0 mm from the left, 16 mm from the front, 0 mm up
  lid: 218 mm wide, 9 mm deep, 138 mm high; 0 mm from the left, 154 mm from the front, 89 mm up
  knob: 16 mm wide, 16 mm deep, 16 mm high; 101 mm from the left, 150.5 mm from the front, 227 mm up`);
  assert.match(at("examples/keepsake-box.3d", "lid angle 45 degrees").text, /lid: .* {3}\(the box round it, as it is turned\)/);
  assert.match(at("trials/comparison-2/key/models/screen.3d", "angle 1 0°", "angle 2 180°").text, /^Screen: sound, but at angle 1 0° and angle 2 180° parts overlap\n[\s\S]*\nAt angle 1 0° and angle 2 180°\n {2}NO {3}post and panel 3 overlap, by about 30 mm\.\n {2}overall/);
  assert.deepEqual(at("examples/keepsake-box.3d", "lid angle 145°"), { code: 2, text: "lid angle goes from 0° to 100°, so it is never 145°.\n" });
  assert.deepEqual(at("examples/keepsake-box.3d", "lid 45°"), { code: 2, text: `Keepsake box has no hinge angle called "lid". It has lid angle.\n` });
  assert.deepEqual(at("examples/keepsake-box.3d", "wide open"), { code: 2, text: `"wide open" is not an angle. Write --at "lid angle 45°".\n` });
});
