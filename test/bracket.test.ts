// Parts made from several shapes: the Shelf bracket against the same built by hand, and what is said when it is changed.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { area, volume } from "../by-hand/kernel.ts";
import { bracket } from "../by-hand/shelf-bracket.ts";
import { check, type Report } from "../src/check.ts";
import type { Second } from "../src/engines/engine.ts";
import { manifold } from "../src/engines/manifold.ts";
import { opencascade } from "../src/engines/opencascade.ts";
import { read } from "../src/read.ts";
import { asSaid, lines, tell } from "../src/tell.ts";

const file = readFileSync(new URL("../examples/shelf-bracket.3d", import.meta.url), "utf8");
const engines = { full: await opencascade(), second: await manifold(256) };
const changed = (...changes: [from: string | RegExp, to: string][]): string => changes.reduce((text, [from, to]) => {
  const next = text.replace(from, to);
  assert.notEqual(next, text, `${from} is in the file`);
  return next;
}, file);
function run(source: string, using: Parameters<typeof check>[3] = engines): Report {
  const f = read(source);
  assert.deepEqual(f.problems, []);
  return check(f.models, f.models[0]!.name, [], using);
}
/** What is wrong with it, or how each thing that it says was found. */
function told(source: string): string[] {
  const f = read(source);
  if (f.problems.length) return f.problems.map((p) => p.text + lines(p.at));
  const r = check(f.models, f.models[0]!.name, [], engines);
  if (r.problems.length) return [r.verdict, ...r.problems.map((p) => p.text + lines(p.at))];
  return [r.verdict, ...[...r.mustHold, ...r.expected].map((c) => `${c.holds ? "yes" : "no"}: ${c.found}`)];
}
const model = (body: string): string => `model T\n  made of: oak, 700 kg/m3\n${body.trim().split("\n").map((l) => `  ${l}`).join("\n")}\n`;
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) < b * 1e-6, `${what}: ${a}, and by hand ${b}`);

test("it is as its file says, and as built by hand, at other sizes too", () => {
  assert.ok(asSaid(run(file)));
  for (const thickness of [3, 5, 8]) for (const boltHole of [6.6, 6.8]) {
    const s = run(changed([/thickness: 5 mm/, `thickness: ${thickness} mm `], [/6\.6 mm across/, `${boltHole} mm  across`])).worked!.parts[0]!.solid;
    const made = engines.full.make(s);
    assert.ok(!("not" in made));
    const byHand = bracket({ boltHole, thickness });
    near(made.volume, volume(byHand), "volume");
    near(made.surface, area(byHand), "surface");
    assert.equal(made.bodies, 1);
  }
});

test("a second engine that finds something else is not passed over", () => {
  const wrong: Second = { ...engines.second, measure: (s) => { const m = engines.second.measure(s)!; return { ...m, volume: m.volume * 1.01 }; } };
  const r = run(file, { ...engines, second: wrong });
  assert.equal(r.verdict, "not sound");
  assert.deepEqual(r.problems.map((p) => p.text), ["OpenCascade and Manifold do not agree on what bracket is: its volume is about 23839.933 mm3 by one, and about 24077.784 mm3 by the other. One of them is wrong, so neither is to be relied on here."]);
});

test("how many edges were rounded is told, and where one ends", () => {
  const rounded = (body: string) => run(model(`${lid}${body}`)).rounded!.map((x) => x.text + lines([x.at]));
  assert.deepEqual(rounded("  round the lid's edges: 5 mm"), ["12 edges are rounded by 5 mm: lid's edges [line 4]"]);
  assert.deepEqual(rounded(`  round ${uprights}: 10 mm\n  round the lid's top and bottom edges: 5 mm`), [
    "4 edges are rounded by 10 mm: lid's left front, left back, right front and right back edges [line 4]",
    "8 edges are rounded by 5 mm, and the 8 rounded corners between them: lid's top and bottom edges [line 5]",
  ]);
  assert.deepEqual(rounded("  round the lid's left front edge: 10 mm\n  round the lid's top edges: 5 mm"), ["4 edges are rounded by 5 mm, and the rounded corner between them: lid's top edges [line 5]"]);
  assert.deepEqual(rounded("  round the lid's left front edge: 10 mm\n  round the lid's top front edge: 5 mm"), [
    `the rounding of the edge where lid's top meets lid's front ends in a crease at the edge where lid's left meets lid's front, rounded before it. To go on round, round "lid's top edges" [line 5]`,
  ]);
  // it could not go round by more than the corner is rounded
  assert.deepEqual(rounded("  round the lid's left front edge: 4 mm\n  round the lid's top front edge: 5 mm"), [
    "the rounding of the edge where lid's top meets lid's front ends in a crease at the edge where lid's left meets lid's front, rounded before it [line 5]",
  ]);
  const source = model(`${lid}  round the lid's edges: 5 mm`);
  assert.match(tell(run(source), source), /Worked out\n  overall: .*\n  12 edges are rounded by 5 mm: lid's edges \[line 4\]\n/);
});

test("what it rests on is told", () => {
  const all = tell(run(file), file);
  assert.match(all, /bracket was made by OpenCascade\. .* right to about one part in a million\. Manifold, .* agrees, as closely as those allow: to 0\.1 %\./);
  assert.match(all, /2 shapes have an allowance\. What is asked "at every allowance" was looked at with each of them at both ends/);
});

test("an allowance that nothing asks about is listed, and how to ask", () => {
  const plain = run(changed([", at every allowance", ""])).unasked!;
  assert.deepEqual(plain.looks.map((l) => l.ask), ["left", "right"].map((side) => `bolt hole ${side}'s side is at least 8 mm inside the foot's left, right and front, at every allowance`));
  assert.deepEqual(run(file).unasked!.looks, []);
  assert.deepEqual(run(changed([/  must hold:\n.*\n/, ""])).unasked!.limits[1], { what: "what bolt hole left and bolt hole right may come near, at every allowance", ask: `give a limit, "at every allowance"` });
});

const post = "part post: a cylinder, 40 mm across, 100 mm high, standing\n";
const plank = "part plank: a box, 200 mm wide, 100 mm deep, 20 mm high\n";
const drilled = `${plank}  cut hole: a cylinder, 10 mm across, standing, endless\n    it is centred on the plank\n`;
const peg = "part peg: a cylinder, 10 mm across, 50 mm high, standing\n  it is centred on the hole, left to right and front to back\n  its bottom is level with the plank's bottom\n";
const roller = "part roller: a cylinder, 30 mm across, 80 mm long, lying front to back\n  its bottom touches the plank's top\n  it is centred on the plank, front to back\n";
const step = `part step:
  start with low: a box, 100 mm wide, 60 mm deep, 20 mm high
  add high: a box, 100 mm wide, 30 mm deep, 20 mm high
    its bottom touches the low's top
    its left and back are level with the low's
`;
const lid = "part lid: a box, 40 mm wide, 30 mm deep, 20 mm high\n";
const uprights = "the lid's left front, left back, right front and right back edges";
const post_ = "part plate:\n  start with foot: a box, 100 mm wide, 100 mm deep, 10 mm high\n  add post: a box, 40 mm wide, 30 mm deep, 40 mm high\n    its bottom touches the foot's top\n    it is centred on the foot, left to right and front to back\n";
const tray = "part tray: a box, 100 mm wide, 80 mm deep, 30 mm high\n  cut hollow: a box, 90 mm wide, 70 mm deep, 25 mm high\n    it is centred on the tray, left to right and front to back\n    its top is level with the tray's top\n";
const volume_ = (mm3: number, of = "lid") => `expect:\n  the ${of}'s volume is ${mm3} mm3`;
const cases: Record<string, [what: string, source: string, told: string[]][]> = {
  "allowances": [
    ["the worst of them counts", changed(["its axis is 12 mm inside", "its axis is 11.3 mm inside"]),
      ["not sound", "bolt hole left's side is 7.9 mm inside foot's left, with bolt hole left 0.2 mm more across, and must be at least 8 mm inside it. [line 29]", "bolt hole right's side is 7.9 mm inside foot's right, with bolt hole right 0.2 mm more across, and must be at least 8 mm inside it. [line 29]"]],
    ["and only where it is asked for", changed(["its axis is 12 mm inside", "its axis is 11.3 mm inside"], [", at every allowance", ""]),
      ["sound", "yes: it is so", "yes: it is so", "yes: it is 60 mm wide, 50 mm deep, 40 mm high", "yes: bracket's volume is about 23839.9 mm3", "yes: bracket's surface is about 11050.5 mm2", "yes: mass is about 187.143 g"]],
    ["two at once, each to its worse end", model(`${plank}  cut slot: a box, 10 mm wide, 100 mm deep, 20 mm high\n    it is centred on the plank\n    allowance: 0 to +0.3 mm wide\npart block: a box, 30 mm wide, 30 mm deep, 30 mm high\n  its right is 20 mm left of the slot's left\n  its bottom touches the plank's top\n  it is centred on the plank, front to back\n  allowance: -0.1 to +0.1 mm wide\nmust hold:\n  the block's left is at least 45 mm inside the plank's left, at every allowance`),
      ["not sound", "block's left is 44.75 mm inside plank's left, with slot 0.3 mm wider and block 0.1 mm wider, and must be at least 45 mm inside it. [line 13]"]],
    ["from more to less", changed(["0 to +0.2 mm across", "+0.2 to 0 mm across"]),
      [`An allowance goes from the least to the most, as in "-0.1 to +0.1 mm wide". [line 22]`]],
    ["of what the line does not say", changed(["0 to +0.2 mm across", "0 to +0.2 mm deep"]),
      ["The line of bolt hole {side} does not say how deep it is, so there is nothing that this allows more or less of. [lines 19, 22]"]],
    ["down to nothing", changed(["0 to +0.2 mm across", "-7 to 0 mm across"]),
      ["not sound", "With its allowance, bolt hole left could be -0.4 mm across. [line 22]", "With its allowance, bolt hole right could be -0.4 mm across. [line 22]"]],
    ["with which the rest cannot be so", model(`${plank}part lid: a box, 200 mm wide, 100 mm deep, 5 mm high\n  its left, right, front and back are level with the plank's\n  its bottom touches the plank's top\n  allowance: 0 to +1 mm wide\nmust hold:\n  the lid's top is at least 1 mm above the plank's top, at every allowance`),
      ["not sound", "If lid is 1 mm wider, as its allowance lets it be, these cannot all be so. [lines 7, 3, 4, 5]"]],
    ["asked of none", changed(["      allowance: 0 to +0.2 mm across\n", ""]),
      ["cannot be read", `"at every allowance" needs one, and nothing here has a line such as "allowance: 0 to +0.2 mm across". [line 28]`]],
    ["of what is not a distance in a direction", changed(["each bolt hole's side is at least 8 mm inside the foot's left, right and front", "no parts overlap"]),
      ["cannot be read", `At every allowance, this version tests how far places are apart in a direction, as in "A's top is at least 5 mm above B's top" and "A's side is at least 5 mm inside B's left". [line 29]`]],
  ],
  "rounding": [
    ["an outer edge", changed(["the foot's top meets the upright's front", "the foot's top meets the foot's front"]),
      ["sound", "yes: bolt hole left's side is 8.6 mm inside foot's left, with bolt hole left 0.2 mm more across", "yes: bolt hole right's side is 8.6 mm inside foot's right, with bolt hole right 0.2 mm more across", "yes: it is 60 mm wide, 50 mm deep, 40 mm high", "no: bracket's volume is about 23427.9 mm3, and not 23839.9 mm3", "no: bracket's surface is about 11036.8 mm2, and not 11050.5 mm2", "no: mass is about 183.909 g, and not 187 g"]],
    ["too much", changed(["front: 4 mm", "front: 40 mm"]),
      ["not sound", "Rounding the edge where foot's top meets upright's front by 40 mm comes to where one of these sides is not whole, or something else stands, and how it goes on there is not said. Round by less, or put the rounding before the step that is in its way. [line 26]"]],
    ["into a hole", changed(["its axis is 15 mm inside", "its axis is 39 mm inside"]),
      ["not sound", "Rounding the edge where foot's top meets upright's front by 4 mm comes to where one of these sides is not whole, or something else stands, and how it goes on there is not said. Round by less, or put the rounding before the step that is in its way. [line 26]"]],
    ["where there is no edge", changed(["the foot's top meets the upright's front", "the foot's top meets the upright's back"]),
      ["not sound", "There is no edge where foot's top meets upright's back, once the steps before it are taken. [line 26]"]],
    ["two sides that never meet", changed(["the foot's top meets the upright's front", "the foot's top meets the upright's bottom"]),
      ["cannot be read", `"the foot's top meets the upright's bottom" cannot be read: a top and a bottom do not meet in an edge. [line 26]`]],
    ["something round", changed(["the foot's top meets the upright's front", "the foot's top meets bolt hole left's front"]),
      ["cannot be read", "This version rounds a straight edge, where two flat sides meet, and bolt hole left is a cylinder. [line 26]"]],
    ["all edges", changed(["the edge where the foot's top meets the upright's front", "the edges"]),
      ["cannot be read", `"the edges" does not say which edges. It is written "the edge where the foot's top meets the upright's front", or "the lid's top front edge". Of several, "the lid's top edges" are all those round its top, and "the lid's edges" are all twelve. [line 26]`]],
    ["two that share a corner", model(`${step}  round the low's top front edge: 5 mm\n  round the low's top left edge: 5 mm\n${volume_(179315, "step")}`),
      ["sound", "yes: step's volume is about 179315 mm3"]],
    ["an edge that is part of a longer one", model(`${step}  round the edge where the low's left meets the low's back: 5 mm`),
      ["not sound", "The edge where low's left meets low's back does not end where they do. It goes on along something else, and this version does not say how a rounding would end there. [line 8]"]],
    ["before what it is on is there", changed([/    round the edge.*\n/, ""], ["    add upright", "    round the edge where the foot's top meets the upright's front: 4 mm\n    add upright"]),
      ["cannot be read", "upright comes after this, and steps are taken in the order written. [lines 14, 15]"]],
    ["by nothing", changed(["front: 4 mm", "front: 0 mm"]),
      ["cannot be read", "A length here has to be more than nothing. [line 26]"]],
  ],
  "several edges": [
    ["all of them", model(`${lid}  round the lid's edges: 5 mm\n${volume_(22236)}`),
      ["sound", "yes: lid's volume is about 22236 mm3"]],
    ["all round one side", model(`${lid}  round the lid's top edges: 5 mm\n${volume_(23297)}`),
      ["sound", "yes: lid's volume is about 23296.8 mm3"]],
    ["all round two", model(`${lid}  round its top and bottom edges: 5 mm\n${volume_(22594)}`),
      ["sound", "yes: lid's volume is about 22593.7 mm3"]],
    ["three that are named", model(`${lid}  round the lid's top front, top left and left front edges: 5 mm\n${volume_(23538)}`),
      ["sound", "yes: lid's volume is about 23538.1 mm3"]],
    ["on round corners that are rounded", model(`${lid}  round ${uprights}: 10 mm\n  round the lid's top edges: 5 mm\n${volume_(21662)}`),
      ["sound", "yes: lid's volume is about 21661.8 mm3"]],
    ["the foot of a post", model(`${post_}  round the post's left front, left back, right front and right back edges: 6 mm\n  round the post's bottom edges: 5 mm\n${volume_(147497, "plate")}`),
      ["sound", "yes: plate's volume is about 147497 mm3"]],
    ["the floor of a hollow", model(`${tray}  round the hollow's bottom edges: 5 mm\n${volume_(84169, "tray")}`),
      ["sound", "yes: tray's volume is about 84169 mm3"]],
    ["the third edge in another step", model(`${lid}  round the lid's top front and top left edges: 5 mm\n  round the lid's left front edge: 5 mm`),
      ["not sound", `Three rounded edges would meet at one corner, where lid's left, lid's front and lid's top do, and they are not all rounded in one step, so it is not said how they meet. Name the three in one step. Or round one of them first, and then all the edges round the side that it ends at, as in "round lid's top edges: 5 mm". [lines 5, 4]`]],
    ["round a corner that is too tight", model(`${lid}  round ${uprights}: 4 mm\n  round the lid's top edges: 5 mm`),
      ["not sound", "The edge where lid's left meets lid's front is rounded by 4 mm, and a rounding of 5 mm cannot go round so tight a corner. Round lid's top edges by no more than 4 mm, or that edge by 5 mm or more. [lines 5, 4]"]],
    ["the foot of a post with sharp edges", model(`${post_}  round the post's bottom edges: 5 mm`),
      ["not sound", "Two roundings would meet where the edge where post's left meets post's bottom and the edge where post's front meets post's bottom end, and it is not said how. That is not a corner of a box, nor of a hollow like one: it is such as at the foot of a post on a plate. If the upright edge of such a post is rounded first, all the edges round its foot can be rounded after it. [line 8]"]],
    ["an edge that is rounded already", model(`${lid}  round the lid's top front edge: 5 mm\n  round the lid's edges: 5 mm`),
      ["not sound", "The edge where lid's front meets lid's top is rounded already, by 5 mm. [lines 5, 4]"]],
    ["too much for them", model(`${lid}  round the lid's edges: 10 mm`),
      ["not sound", "OpenCascade cannot round lid's edges by 10 mm. Most often there is not room for so much. [line 4]"]],
    ["of a part made from several", model(`${post_}  round the plate's top edges: 5 mm`),
      ["cannot be read", `"the plate's top edges" cannot be read: plate is made from several shapes, so say it of one of them: foot and post. [line 8]`]],
    ["of a cylinder", model("part rod: a cylinder, 30 mm across, 80 mm high, standing\n  round the rod's top edges: 2 mm"),
      ["cannot be read", "This version rounds a straight edge, where two flat sides meet, and rod is a cylinder. [line 4]"]],
    ["of what is not there", model(`${lid}  round the box's edges: 5 mm`),
      ["cannot be read", `"the box's edges" cannot be read: there is no part called "box". [line 4]`]],
  ],
  "which edges": [
    ["one edge of a top", model(`${lid}  round the lid's top edge: 5 mm`),
      ["cannot be read", `A top has four edges. Write "the lid's top edges" for all four, or the other side as well for one of them, as in "the lid's top front edge". [line 4]`]],
    ["one, or all round both", model(`${lid}  round the lid's top front edges: 5 mm`),
      ["cannot be read", `"top front edges" can be read in two ways. Write "the lid's top front edge" for the one where the two meet, or "the lid's top and front edges" for all those round both. [line 4]`]],
    ["the same the other way", model(`${lid}  round the lid's top and front edge: 5 mm`),
      ["cannot be read", `"top and front edge" can be read in two ways. Write "the lid's top front edge" for the one where the two meet, or "the lid's top and front edges" for all those round both. [line 4]`]],
    ["a side and an edge", model(`${lid}  round the lid's top and left front edges: 5 mm`),
      ["cannot be read", `"top and left front edges" can be read in two ways: "top" can be all the edges round the top, or go with a word beside it. Write each edge with both its sides, as in "the lid's top front, top left and left front edges", or all those round a side in a step of their own. [line 4]`]],
    ["an edge and sides", model(`${lid}  round the lid's top front, left and right edges: 5 mm`),
      ["cannot be read", `"top front, left and right edges" can be read in two ways: "left" can be all the edges round the left, or go with a word beside it. Write each edge with both its sides, as in "the lid's top front, top left and left front edges", or all those round a side in a step of their own. [line 4]`]],
    ["more than one edge", model(`${lid}  round the lid's top front and top left edge: 5 mm`),
      ["cannot be read", `"top front and top left" are more than one, so write "the lid's top front and top left edges". [line 4]`]],
    ["the same one twice", model(`${lid}  round the lid's top front and front top edges: 5 mm`),
      ["cannot be read", `"front top" is there twice. [line 4]`]],
    ["two that never meet", model(`${lid}  round the lid's top bottom and top left edges: 5 mm`),
      ["cannot be read", `"the lid's top bottom and top left edges" cannot be read: a top and a bottom do not meet in an edge. [line 4]`]],
    ["no and", model(`${lid}  round the lid's top, bottom edges: 5 mm`),
      ["cannot be read", `"top, bottom" is written "top and bottom". [line 4]`]],
    ["another word", model(`${lid}  round the lid's upper edges: 5 mm`),
      ["cannot be read", `"the lid's upper edges" does not say which edges. It is written "the edge where the foot's top meets the upright's front", or "the lid's top front edge". Of several, "the lid's top edges" are all those round its top, and "the lid's edges" are all twelve. [line 4]`]],
  ],
  "steps": [
    ["nothing is left", changed(["its top is level with the upright's top", "its bottom is 1 mm above the upright's top"]),
      ["not sound", "Nothing is left of bracket, once it is kept within arch. [lines 12, 16]"]],
    ["all is cut away", changed(["cut fixing hole: a cylinder, 8.4 mm across", "cut fixing hole: a cylinder, 200 mm across"]),
      ["not sound", "Nothing is left of bracket, once fixing hole is cut from it. [lines 12, 23]"]],
    ["without a start", changed(["start with foot", "add foot"]),
      [`bracket has nothing yet to add to. It begins with "start with NAME: a box, ...". [line 13]`]],
    ["two starts", changed(["add upright", "start with upright"]),
      [`bracket starts once. What comes after is "add", "keep within" or "cut". [line 14]`]],
    ["added to a part that is one shape", model(`${plank}  add lip: a box, 200 mm wide, 5 mm deep, 40 mm high\n    its left, front and bottom are level with the plank's`),
      [`plank is one shape by its own line, so "plank's top" is that shape's. To make it from several, write "part plank:" with nothing after it, and "start with NAME: a box, ..." beneath, so that each has a name. [lines 3, 4]`]],
    ["no steps", model("part bracket:"),
      [`Nothing says what bracket is. Write "part bracket: a box, ...", or "start with NAME: a box, ..." beneath it. [line 3]`]],
    ["a place of the whole", changed(["mass is 187 g", "the bracket's top is 40 mm above the foot's bottom"]),
      ["cannot be read", `"the bracket's top is 40 mm above the foot's bottom" cannot be read: bracket is made from several shapes, so say it of one of them: foot, upright, arch, bolt hole left and so on. [line 35]`]],
    ["where the whole is", changed(["    start with foot", "    it is centred on the foot\n    start with foot"]),
      ["cannot be read", `"it is centred on the foot" cannot be read: bracket is made from several shapes, so say it of one of them: foot, upright, arch, bolt hole left and so on. [line 13]`]],
  ],
  "cylinders": [
    ["which way it lies", changed(["8.4 mm across, lying front to back, endless", "8.4 mm across, endless"]),
      [`Which way the cylinder "fixing hole" lies is not said. Say "standing", "lying front to back" or "lying left to right". [line 23]`]],
    ["no length", changed(["8.4 mm across, lying front to back, endless", "8.4 mm across, lying front to back"]),
      ["open", "Nothing settles how deep fixing hole is, nor where it is, to the front or back. [line 23]"]],
    ["how high one is that lies", changed(["8.4 mm across, lying front to back, endless", "8.4 mm across, 5 mm high, lying front to back"]),
      [`"fixing hole" lies, so how high it is, is how far it is across. Say "5 mm long" of the way that it lies. [line 23]`]],
    ["to start with, endless", changed(["start with foot: a box, 60 mm wide, 50 mm deep, thickness high", "start with foot: a cylinder, 60 mm across, standing, endless"]),
      ["bracket would have no ends. Only what is cut away, or what a part is kept within, can be endless. [line 13]"]],
    ["the top of an endless one", changed(["its axis is 15 mm inside the foot's front", "its top is level with the foot's top"]),
      ["cannot be read", `"its top is level with the foot's top" cannot be read: bolt hole left is endless, so it has no top. [line 21]`, `"its top is level with the foot's top" cannot be read: bolt hole right is endless, so it has no top. [line 21]`]],
    ["its axis, along itself", changed(["its axis is 15 mm inside the foot's front", "its axis is 15 mm inside the foot's top"]),
      ["cannot be read", `"its axis is 15 mm inside the foot's top" cannot be read: bolt hole left's axis runs up and down, so it is nowhere in particular up or down. [line 21]`, `"its axis is 15 mm inside the foot's top" cannot be read: bolt hole right's axis runs up and down, so it is nowhere in particular up or down. [line 21]`]],
    ["its side, toward an end", changed(["left, right and front, at", "top, at"]),
      ["cannot be read", `"bolt hole left's side is at least 8 mm inside the foot's top" cannot be read: bolt hole left's side goes round it, and does not face the top. [line 29]`]],
    ["the axis of a box", changed(["its top is level with the upright's top", "its top is level with the upright's axis"]),
      ["cannot be read", `"its top is level with the upright's axis" cannot be read: upright is not a cylinder, so it has no axis. "it is centred on B" is said of anything. [line 18]`]],
    ["two axes, level", model("part one: a cylinder, 10 mm across, 30 mm long, lying front to back\npart two: a cylinder, 10 mm across, 30 mm long, lying front to back\n  its axis is 30 mm right of the one's axis\n  its axis is level with the one's axis\n  its front is level with the one's front"),
      ["cannot be read", `"its axis is level with the one's axis" cannot be read: two axes can be level in more than one direction. Say which, as in "two is centred on one, up and down". [line 6]`]],
    ["with a hinge", model("part base: a box, 100 mm wide, 100 mm deep, 20 mm high\n  cut hole: a cylinder, 5 mm across, standing, endless\n    it is centred on the base\npart lid: a box, 100 mm wide, 100 mm deep, 5 mm high\n  its bottom touches the base's top\n  its left and front are level with the base's\n  hinged to the base: about the base's top back edge, its front moving up\n    called turn, from 0° to 90°"),
      ["cannot be read", "This version turns only what is made of boxes, and whole balls, and looks for overlap only with those. base is partly round. [lines 9, 3]"]],
  ],
  "a pattern over words, and each": [
    ["one word twice", changed(["left, right: a cyl", "left, left: a cyl"]),
      [`"for side in left, left" needs a list of different words, as in "for side in left, right". [line 19]`]],
    ["a word that is no side", changed(["for side in left, right: a cyl", "for side in left, middle: a cyl"]),
      ["cannot be read", `"its axis is 12 mm inside the foot's middle" cannot be read: "middle" is not a side or a list of them. A box has left, right, front, back, bottom and top. [line 20]`]],
    ["the word left out of the name", changed(["cut bolt hole {side}", "cut bolt hole"]),
      ["cannot be read", `Every cut this makes is called "bolt hole". Put the word in its name, as in "bolt hole {side}". [line 19]`]],
    ["each of what there is not", changed(["each bolt hole's", "each hole's"]),
      ["cannot be read", `"each" goes with the name that a pattern gives, as in "each shelf" where it makes "shelf {n}". Here there is "bolt hole". [line 29]`]],
    ["each, twice", changed(["inside the foot's left, right and front", "inside each bolt hole's left"]),
      ["cannot be read", `This version reads "each" once in a sentence. [line 29]`]],
  ],
  "parts that are round": [
    ["a peg in its hole touches, and shares nothing", model(`${drilled}${peg}must hold:\n  no parts float\n  no parts overlap\nexpect:\n  overall: 200 mm wide, 100 mm deep, 50 mm high\n  the peg's volume is 3927 mm3\n  the peg's surface is 1727.9 mm2\n  the peg is 50 mm high`),
      ["sound", "yes: none do", "yes: none do", "yes: it is 200 mm wide, 100 mm deep, 50 mm high", "yes: peg's volume is about 3926.99 mm3", "yes: peg's surface is about 1727.88 mm2", "yes: peg is 50 mm high"]],
    ["a peg too thick for it", model(`${drilled}${peg.replace("10 mm across", "10.5 mm across")}`),
      ["not sound", "plank and peg overlap, by about 161.007 mm3, in a space of 10.5 mm x 10.5 mm x 20 mm. [lines 3, 6]"]],
    ["a peg too thin for it", model(`${drilled}${peg.replace("10 mm across", "9 mm across")}must hold:\n  no parts float`),
      ["not sound", "peg floats: nothing links it to plank. [line 10]"]],
    ["a roller lies on a plank", model(`${plank}${roller}  it is centred on the plank, left to right\nmust hold:\n  no parts float`),
      ["sound", "yes: none do"]],
    ["and beside it", model(`${plank}${roller}  its left is 1 mm right of the plank's right`),
      ["not sound", "roller's bottom touches the plank's top: they are level, and do not meet anywhere. [line 5]"]],
    ["how far apart", model(`${post}part rod: a cylinder, 10 mm across, 100 mm high, standing\n  its axis is 30 mm right of the post's axis\n  its axis is 40 mm behind the post's axis\n  its bottom is level with the post's bottom\nmust hold:\n  the post is at least 25 mm from the rod\n  the post is at least 26 mm from the rod`),
      ["not sound", "post is 25 mm from rod, and must be at least 26 mm. [line 10]"]],
    ["a marble in a bowl", model("part bowl: a box, 100 mm wide, 100 mm deep, 50 mm high\n  cut hollow: a ball, 90 mm across\n    it is centred on the bowl, left to right and front to back\n    its bottom is 5 mm inside the bowl's bottom\npart marble: a ball, 10 mm across\n  it is centred on the hollow, left to right and front to back\n  its bottom touches the hollow's bottom\nmust hold:\n  no parts float\nexpect:\n  the bowl's volume is 309148 mm3"),
      ["sound", "yes: none do", "yes: bowl's volume is about 309148 mm3"]],
    ["very small", model("part atom: a cylinder, 100 pm across, 200 pm high, standing\n  cut core: a cylinder, 50 pm across, standing, endless\n    it is centred on the atom\nexpect:\n  overall: 100 pm wide, 100 pm deep, 200 pm high"),
      ["sound", "yes: it is 100 pm wide, 100 pm deep, 200 pm high"]],
    ["very large", model("part moon: a cylinder, 3000 km across, 2000 km high, standing\n  cut core: a cylinder, 1000 km across, standing, endless\n    it is centred on the moon\nexpect:\n  overall: 3000 km wide, 3000 km deep, 2000 km high"),
      ["sound", "yes: it is 3000 km wide, 3000 km deep, 2000 km high"]],
  ],
  "made from boxes alone, it is exact": [
    ["volume and surface", model(`${step}expect:\n  the step's volume is 180 cm3\n  the step's surface is 236 cm2\n  the step is 40 mm high\n  the low's volume is 120 cm3\n  mass is 126 g`),
      ["sound", "yes: step's volume is 180 cm3", "yes: step's surface is 236 cm2", "yes: step is 40 mm high", "yes: low's volume is 120 cm3", "yes: mass is 126 g"]],
  ],
};
for (const [about, all] of Object.entries(cases))
  test(about, async (t) => {
    for (const [what, source, expected] of all) await t.test(what, () => assert.deepEqual(told(source), expected));
  });

test("a part in two pieces is told of, and is not refused", () => {
  const r = run(model(step.replace("its bottom touches the low's top", "its bottom is 5 mm above the low's top")));
  assert.equal(r.verdict, "sound");
  assert.deepEqual(r.inPieces, [{ part: "step", pieces: 2 }]);
  assert.match(tell(r, ""), /step is in 2 separate pieces/);
  assert.equal(run(file).inPieces, undefined);
});
