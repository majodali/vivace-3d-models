// Outlines of straight lines and arcs, pushed and spun: the Tumbler and the Wall hook against the same built by hand, others against
// formulas, and what is said when one does not go round anything.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { area, volume } from "../by-hand/kernel.ts";
import { areaIn, lengthOf, type P, type Run, spun, spunSurface, spunVolume } from "../by-hand/outlines.ts";
import { tumbler } from "../by-hand/tumbler.ts";
import { hook } from "../by-hand/wall-hook.ts";
import { check, type Report } from "../src/check.ts";
import { manifold } from "../src/engines/manifold.ts";
import { opencascade } from "../src/engines/opencascade.ts";
import { type Change, read } from "../src/read.ts";
import { asSaid, lines, tell } from "../src/tell.ts";
import { readAmount } from "../src/units.ts";

const engines = { full: await opencascade(), second: await manifold(256) };
const example = (name: string) => readFileSync(new URL(`../examples/${name}.3d`, import.meta.url), "utf8");
function run(source: string, sizes: Record<string, string> = {}): Report {
  const f = read(source);
  assert.deepEqual(f.problems, []);
  return check(f.models, f.models[0]!.name, Object.entries(sizes).map(([size, to]): Change => ({ size, to: readAmount(to.split(" "))!, at: 0 })), engines);
}
const made = (r: Report) => { const m = engines.full.make(r.worked!.parts[0]!.solid); assert.ok(!("not" in m)); return m; };
const near = (a: number, b: number, what: string) => assert.ok(Math.abs(a - b) <= Math.abs(b) * 1e-9, `${what}: ${a}, and by hand ${b}`);

test("the Tumbler and the Wall hook are as their files say, and as built by hand", () => {
  for (const [name, byHand] of [["tumbler", spun(tumbler())], ["wall-hook", hook()]] as const) {
    const r = run(example(name));
    assert.ok(asSaid(r), name);
    near(made(r).volume, volume(byHand), name);
    near(made(r).surface, area(byHand), name);
  }
  for (const height of [70, 101.5, 130]) near(made(run(example("tumbler"), { height: `${height} mm` })).volume, spunVolume(tumbler(height)), `${height} high`);
});
test("the Mug is not read yet, and what is missing is named", () => {
  assert.deepEqual(read(example("mug")).problems.map((p) => p.text), [
    `This version does not read "hollow out" yet.`,
    `"a circle" is not a shape this version can make. It makes a box, a ball, a cylinder, and an outline that is pushed or spun round.`,
    `This version does not read "blend" yet.`,
    `This version does not read "line" yet.`,
  ]);
});
test("its lines are told, with what was worked out", () => {
  const of = (name: string, sizes = {}) => tell(run(example(name), sizes), "", true).split("\n").filter((l) => l.startsWith("    ")).map((l) => l.trim());
  assert.deepEqual(of("tumbler", { height: "100 mm" }), [
    "foot: straight, 29 mm out",
    "heel: an arc, 12 mm out and 12 mm up, with a radius of 12 mm",
    "wall: straight, 86 mm up",
    "rim: an arc, 4 mm in, with a radius of 2 mm",
    "inner wall: straight, 86 mm down",
    "inner heel: an arc, 8 mm in and 8 mm down, with a radius of 8 mm",
    "floor: straight, 29 mm in",
  ]);
  assert.deepEqual(of("wall-hook", { thickness: "5 mm" }).filter((l) => /^(lip|inner bend|face)/.test(l)), [
    "lip: straight, 5 mm to the back and 3 mm down",
    "inner bend: an arc, 30 mm to the back, with a radius of 15 mm",
    "face: straight, 70 mm up",
  ]);
});

const model = (body: string): string => `model T\n  made of: oak, 700 kg/m3\n${body.trim().split("\n").map((l) => `  ${l}`).join("\n")}\n`;
/** A part of one outline. Its lines are parted by " / ". */
const part = (head: string, ls: string): string => `part p: an outline ${head}\n${ls.split(" / ").map((l) => `  ${l}\n`).join("")}`;
const whole = (x: number[]): number[] => x.map((v) => Math.round(v * 1e6) / 1e6 + 0);

test("pushed in each direction, and spun about each, it lies the way that its words say", () => {
  const wedge = (along: string, ls: string) => made(run(model(part(along, ls))));
  const middle = (r: Report) => { const s = engines.full.skin(r.worked!.parts[0]!.solid).corners; return [0, 1, 2].map((i) => s.reduce((t, c) => t + c[i]!, 0) / s.length); };
  const heavy = (along: string, ls: string) => middle(run(model(part(along, ls))));
  // a wedge, 30 long and 10 high, whose upright side is where its first line goes
  const cases: [along: string, ls: string, size: number[], toward: number[]][] = [
    ["pushed front to back, 20 mm deep", "floor: straight, 30 mm to the right / wall: straight, 10 mm up / slope: straight, to the left and down", [30, 20, 10], [1, 0, -1]],
    ["pushed front to back, 20 mm deep", "floor: straight, 30 mm to the left / wall: straight, 10 mm up / slope: straight, to the right and down", [30, 20, 10], [-1, 0, -1]],
    ["pushed left to right, 20 mm wide", "floor: straight, 30 mm to the back / wall: straight, 10 mm up / slope: straight, to the front and down", [20, 30, 10], [0, 1, -1]],
    ["pushed left to right, 20 mm wide", "floor: straight, 30 mm to the front / wall: straight, 10 mm down / slope: straight, to the back and up", [20, 30, 10], [0, -1, 1]],
    ["pushed up, 20 mm high", "near: straight, 30 mm to the right / far: straight, 10 mm to the back / slope: straight, to the left and to the front", [30, 10, 20], [1, -1, 0]],
  ];
  for (const [along, ls, size, toward] of cases) {
    const m = wedge(along, ls);
    assert.deepEqual([whole(m.box.from), whole(m.box.to)], [[0, 0, 0], size]);
    assert.deepEqual(heavy(along, ls).map((x, i) => Math.sign(Math.round((x - size[i]! / 2) * 1e6)) + 0), toward, ls);
    near(m.volume, 3000, ls);
  }
  const cone = (lies: string, up: string) => part(`spun round, ${lies}`, `starts on the axis / foot: straight, 10 mm out / mantle: straight, 10 mm in and 30 mm ${up}`);
  for (const [lies, up, size, toward] of [["standing", "up", [20, 20, 30], [0, 0, -1]], ["standing", "down", [20, 20, 30], [0, 0, 1]], ["lying left to right", "to the right", [30, 20, 20], [-1, 0, 0]], ["lying front to back", "to the front", [20, 30, 20], [0, 1, 0]]] as const) {
    const r = run(model(cone(lies, up)));
    assert.deepEqual(whole(made(r).box.to), size);
    assert.deepEqual(middle(r).map((x, i) => Math.sign(Math.round((x - size[i]! / 2) * 10)) + 0), toward, up);
    near(made(r).volume, (Math.PI * 10 ** 2 * 30) / 3, up);
  }
});
test("left and right change over when they are the model's own", () => {
  const body = part("pushed up, 5 mm high", "near: straight, 30 mm to the left / far: straight, 10 mm to the back / slope: straight, to the right and to the front") + "  cut hole: a cylinder, 2 mm across, standing, endless\n    its axis is 3 mm inside p's left\n    its axis is 3 mm in front of p's back";
  const at = (text: string) => run(text).worked!.parts[0]!.shapes[1]!.box.x[0].toNumber();
  assert.equal(at(model(body)), 2);
  assert.equal(at(model(`left and right: its own\n${body}`)), 26);
});
test("a line that lies square to a direction is a place", () => {
  const stair = "floor: straight, 30 mm to the right / step: straight, 10 mm up / shelf: straight, 20 mm to the left / board: straight, 15 mm up / head: straight, to the left / rear: straight, down";
  const cup = (r: string) => run(model(part("pushed front to back, 20 mm deep", stair) + `part cup: a cylinder, 8 mm across, 10 mm high, standing\n  ${r}\n  its axis is 10 mm left of p's step\n  it is centred on p, front to back`));
  const r = cup("its bottom is level with p's shelf");
  assert.equal(r.verdict, "sound");
  assert.equal(r.worked!.parts[1]!.box.z[0].toNumber(), 10);
  assert.match(cup("its bottom is 2 mm below p's shelf").problems[0]!.text, /^p and cup overlap/);
});
test("of a slope, one of its two ways can be left open", () => {
  const r = run(model(part("pushed left to right, 40 mm wide", "sole: straight, 120 mm to the back / heel: straight, 30 mm up / slope: straight, to the front and 25 mm down / toe: straight, down")));
  assert.deepEqual(tell(r, "", true).split("\n").filter((l) => /slope|toe/.test(l)).map((l) => l.trim()), ["slope: straight, 120 mm to the front and 25 mm down", "toe: straight, 5 mm down"]);
});
test("its size settles its lines, once it is certain which goes furthest", () => {
  const of = (ls: string) => { const r = run(model(part("pushed front to back, 9 mm deep, 40 mm high", ls))); return r.problems.length ? r.problems.map((p) => p.text + lines(p.at)) : tell(r, "", true).split("\n").filter((l) => l.startsWith("    ")).map((l) => l.trim()); };
  // the top of the arc is the top of it all, and 6 of the 40 mm are its own
  assert.deepEqual(of("one: straight, up / over: an arc, 12 mm to the right, tangent to one / other: straight, down / under: straight, to the left"),
    ["one: straight, 34 mm up", "over: an arc, 12 mm to the right, with a radius of 6 mm", "other: straight, 34 mm down", "under: straight, 12 mm to the left"]);
  // a step up and a step down after it: however far the first goes, the second top is the highest, and the start the lowest
  assert.deepEqual(of("one: straight, up / two: straight, 4 mm to the right / three: straight, 5 mm up / four: straight, 4 mm to the right / five: straight, 3 mm down / six: straight, 4 mm to the right / seven: straight, down / eight: straight, to the left").filter((l) => / up$| down$/.test(l)),
    ["one: straight, 35 mm up", "three: straight, 5 mm up", "five: straight, 3 mm down", "seven: straight, 37 mm down"]);
  // first down: that may go lower than the start
  const hint = "How big p is can settle that only once it is certain which of its lines goes furthest.";
  assert.deepEqual(of("one: straight, up / two: straight, 4 mm to the right / three: straight, 5 mm down / four: straight, 4 mm to the right / five: straight, 8 mm up / six: straight, 4 mm to the right / seven: straight, down / eight: straight, to the left"),
    [`Nothing settles how far up p's one goes. ${hint} [line 4]`]);
});
test("where its lines are said, and in which order relations are, makes no difference", () => {
  const ls = ["foot: straight, out", "wall: straight, up", "lid: straight, in"];
  const rules = ["its lid is 12 mm above its foot", "its lid is 2 mm above the post's top"];
  const at = (order: string[]) => { const r = run(model(`${part("spun round, standing, 30 mm across", ["starts on the axis", ...ls].join(" / "))}${order.map((l) => `  ${l}\n`).join("")}  it is centred on the post, left to right and front to back\npart post: a box, 40 mm wide, 40 mm deep, 5 mm high`)); return r.worked!.parts[0]!.box.z.map((z) => z.toNumber()); };
  assert.deepEqual(at(rules), at([...rules].reverse()));
});

test("sixty outlines drawn at random, against formulas and the second engine", () => {
  let seed = 20261;
  const random = () => (seed = (seed * 48271) % 2147483647) / 2147483647;
  const int = (a: number, b: number) => a + Math.floor(random() * (b - a + 1));
  let sound = 0;
  for (let tried = 0; sound < 60; tried++) {
    assert.ok(tried < 400);
    const isSpun = tried % 2 > 0;
    const along = (["x", "y", "z"] as const)[int(0, 2)]!;
    const [right, left, backward, forward] = ["to the right", "to the left", "to the back", "to the front"];
    const [u, v] = isSpun ? [["out", "in"], { x: [right, left], y: [backward, forward], z: ["up", "down"] }[along]] : { x: [[backward, forward], ["up", "down"]], y: [[right, left], ["up", "down"]], z: [[right, left], [backward, forward]] }[along];
    // corners in turn round a middle, and some of the lines between them arcs
    const n = int(3, 6);
    const start: P = [isSpun ? int(12, 20) : 0, 0];
    const middle: P = [start[0] + 11, int(-3, 3)];
    const corners = Array.from({ length: n }, (_, i): P => { const a = Math.atan2(-middle[1], -11) + (2 * Math.PI * i) / n; const r = int(7, 15); return i ? [Math.round(middle[0] + r * Math.cos(a)), Math.round(middle[1] + r * Math.sin(a))] : start; });
    const go: Run["go"] = [];
    const ls = corners.map((p, i) => {
      const q = corners[(i + 1) % n]!;
      const d = [q[0] - p[0], q[1] - p[1]] as P;
      const far = [d[0] && `${Math.abs(d[0])} mm ${u![d[0] > 0 ? 0 : 1]}`, d[1] && `${Math.abs(d[1])} mm ${v![d[1] > 0 ? 0 : 1]}`].filter(Boolean).join(" and ");
      const [k, sign] = [int(0, 1), random() < 0.5 ? 1 : -1];
      if (random() < 0.5 || !d[1 - k]) return go.push({ to: q }), `line${i}: straight, ${far}`;
      // it sets off along one direction, so its middle is right beside its start, and as far from its end
      const c = [...p] as P;
      c[1 - k]! += (d[0] ** 2 + d[1] ** 2) / (2 * d[1 - k]!);
      const r = Math.abs(c[1 - k]! - p[1 - k]!);
      // half way along it is on the far side of the chord, or on the near one if it goes more than half round
      const chord: P = [(p[0] + q[0]) / 2 - c[0], (p[1] + q[1]) / 2 - c[1]];
      const ahead = Math.sign(d[k]!) === sign ? 1 : -1;
      const long = Math.hypot(...chord);
      go.push({ to: q, by: [c[0] + (ahead * r * chord[0]) / long, c[1] + (ahead * r * chord[1]) / long] });
      return `line${i}: an arc, ${far}, starting ${(k ? v! : u!)[sign > 0 ? 0 : 1]}`;
    });
    if (go.some((g) => g.by?.some((x) => !Number.isFinite(x)))) continue; // half a circle has no near side
    const head = isSpun ? `spun round, ${{ x: "lying left to right", y: "lying front to back", z: "standing" }[along]}` : `pushed ${{ x: "left to right, 17 mm wide", y: "front to back, 17 mm deep", z: "up, 17 mm high" }[along]}`;
    const text = model(part(head, [...(isSpun ? [`starts ${start[0]} mm from the axis`] : []), ...ls].join(" / ")));
    const r = run(text);
    if (r.verdict !== "sound") { assert.match(r.problems[0]!.text, /cross, touch or go back|as thin as nothing|over the axis/, text); continue; }
    sound++;
    const line: Run = { from: start, go };
    near(made(r).volume, isSpun ? spunVolume(line) : areaIn(line) * 17, text);
    near(made(r).surface, isSpun ? spunSurface(line) : 2 * areaIn(line) + lengthOf(line) * 17, text);
    const { box } = r.worked!.parts[0]!;
    (["x", "y", "z"] as const).forEach((x, i) => assert.ok(Math.abs(box[x][1].toNumber() - made(r).box.to[i]!) < 2e-6, `${text} how far it goes along ${x}`));
  }
});

/** What is said of an outline that cannot be read, or that does not go round anything. */
function told(source: string): string[] {
  const f = read(source);
  const problems = f.problems.length ? f.problems : check(f.models, "T", [], engines).problems;
  return problems.map((p) => p.text + lines(p.at));
}
const pushed = (ls: string, head = "front to back, 5 mm deep") => part(`pushed ${head}`, ls);
const upright = (ls: string) => part("spun round, standing", ls);
const beside = (relation: string) => `${pushed("one: straight, 10 mm up / two: straight, 4 mm to the right / lip: straight, to the left and down")}part q: a box, 4 mm wide, 5 mm deep, 2 mm high\n  its left and front are level with p's\n  ${relation}`;
const cases: Record<string, [body: string, told: string[]][]> = {
  "what is done with it, and where it starts": [
    [part("pushed up, 5 mm high", "looks: red"), [`This version does not read "looks" yet. [line 4]`]],
    ["part p: an outline pushed up, 5 mm high", [`p is an outline, and has no lines. They stand beneath it, as in "wall: straight, 20 mm up". [line 3]`]],
    ["part p: an outline, 4 mm wide", [`"an outline" does not say what is done with it. It is "an outline spun round", or "an outline pushed left to right", "pushed front to back" or "pushed up". [line 3]`]],
    [pushed("one: straight, 4 mm up", "up, standing, 3 mm high"), [`"p" is pushed up, and that says which way it lies. [line 3]`]],
    [part("spun round, 9 mm high", "starts on the axis / one: straight, out"), [`Which way the outline "p" lies is not said. Say "standing", "lying front to back" or "lying left to right". [line 3]`]],
    [upright("one: straight, 4 mm out / two: straight, 4 mm up / three: straight, in"), [`How far from the axis the outline of p starts is not said. Say "starts on the axis", or "starts 20 mm from the axis", before its lines. [line 3]`]],
    [upright("one: straight, 4 mm out / starts on the axis / two: straight, 4 mm up / three: straight, in"), ["Where the outline starts comes before its lines. [line 5]"]],
    [pushed("starts on the axis / one: straight, 4 mm up / two: straight, 4 mm to the right / three: straight, to the left and down"), ["p is pushed, so its outline starts where its relations put it. What an outline that is spun says is how far from the axis it starts. [line 4]"]],
    ["part p: a box, 4 mm wide, 4 mm deep, 4 mm high\n  one: straight, 4 mm up", ["p is not an outline, so it has no lines of its own. [line 4]"]],
  ],
  "which way its lines go": [
    [pushed("one: strait, 10 mm up / two: straight, down"), [`"strait, 10 mm up" is not a line that this version draws. It draws "wall: straight, 20 mm up" and "heel: an arc, 12 mm out and 12 mm up, tangent to wall". [line 4]`]],
    [pushed("one: straight / two: straight, down"), [`Where one goes is not said. It is said as "20 mm up", "to the right" or "12 mm out and 12 mm up". [line 4]`]],
    [pushed("one: straight, 10 mm / two: straight, down"), [`"10 mm" does not say where one goes, as "20 mm up", "to the right" and "12 mm out and 12 mm up" do. [line 4]`]],
    [pushed("one: straight, 10 mm to the right and up / two: straight, down"), [`"10 mm to the right and up" can be read in two ways: 10 mm can be how far it goes to the right, or how long it is. Say how far it goes each way, or "up and 10 mm to the right" if how far it goes up is to be worked out. [line 4]`]],
    [pushed("one: straight, 4 mm up / two: straight, 4 mm to the back / three: straight, to the front and down"), ["p is pushed front to back, so its lines go to the left, to the right, down and up. two goes to the back. [lines 3, 5]"]],
    [upright("starts on the axis / one: straight, 4 mm to the right / two: straight, in"), ["p is spun round an axis that runs up and down, so its lines go out, in, down and up. one goes to the right. [lines 3, 5]"]],
    [pushed("one: straight, 4 mm up and 3 mm down / two: straight, 4 mm to the right / three: straight, to the left"), ["one cannot go both up and down. [line 4]"]],
    [pushed("one: straight, tall up / two: straight, 4 mm to the right / three: straight, to the left and down"), [`There is no size called "tall". [line 4]`]],
    [pushed("one: straight, 10 mm up / two: straight, 10 mm down"), ["The outline of p has two straight lines, which is too few to go round anything. [line 3]"]],
    [pushed("top: straight, 10 mm up / two: straight, 10 mm down"), [`"top" cannot be the name of a line, because it is what a side is called. [line 4]`]],
    [pushed("end: straight, 10 mm up / two: straight, 10 mm down"), [`"end" cannot be the name of a line, because it is what a place is called. [line 4]`]],
    [pushed("one: straight, 10 mm up / one: straight, 10 mm down"), [`The outline of p has two lines called "one". [lines 4, 5]`]],
  ],
  "what an arc says": [
    [pushed("one: an arc, 10 mm up / two: straight, down"), [`Many arcs go that way, flat ones and deep ones. Say which way one goes at one end: "tangent to" the line beside it, or "starting up" or "ending to the left". [line 4]`]],
    [pushed("one: an arc, 10 mm up, 8 mm in radius / two: straight, down"), [`"8 mm in radius" is not something this version can read of an arc. An arc says where it ends, and which way it goes at one end: "tangent to" the line beside it, or "starting up" or "ending to the left". [line 4]`]],
    [pushed("one: an arc, 10 mm up, tangent to three / two: straight, 4 mm to the right / three: straight, 4 mm down / four: straight, to the left and down"), ["one can only be tangent to a line beside it, which are four and two, and not to three. [line 4]"]],
    [pushed("one: an arc, 10 mm up, starting to the left, ending to the right / two: straight, down"), [`Where an arc ends and which way it goes at one end settle all of it. Of one, two ways are said. Leave one out, or say "tangent to A and B", which tests the second. [line 4]`]],
    [pushed("one: straight, 10 mm up, tangent to two / two: straight, down"), ["one is straight, so it has no need to be tangent. Say of the arc beside it that it is tangent to one. [line 4]"]],
    [pushed("one: an arc, 10 mm up, tangent to two / two: an arc, 4 mm to the right, tangent to one / three: straight, to the left and down"), [`one and two are tangent to each other, and nothing says which way any of them goes. Say it of one, as in "starting up". [lines 4, 5]`]],
    [pushed("one: straight, 10 mm up / two: an arc, 10 mm down, tangent to one"), [`one is beside two at both its ends. Say which way two goes at one of them, as in "starting down". [line 5]`]],
    [pushed("one: straight, 10 mm up / two: an arc, 8 mm to the right and 6 mm up, tangent to one and three / three: straight, 4 mm to the right / four: straight, down / five: straight, to the left"), ["p's two is tangent to one, and so it meets three at an angle, of 16.26°. It cannot be tangent to both and end where it does. [lines 5, 6]"]],
    [pushed("one: an arc, 10 mm up, starting up / two: straight, 4 mm to the right / three: straight, to the left and down"), ["p's one would be straight, as it sets off right toward its end or right away from it. [line 4]"]],
  ],
  "an outline that does not go round one thing": [
    [pushed("one: straight, 10 mm up / two: straight, 4 mm to the right / three: straight, 9 mm down / four: straight, 4 mm to the left"), ["These cannot all be so: together they are out by 1 mm. Change or take out one of them. [lines 4, 5, 6, 7]"]],
    [pushed("one: straight, up / two: straight, 4 mm to the right / three: straight, down / four: straight, 4 mm to the left"), ["Nothing settles how far up p's one goes. [line 4]"]],
    [pushed("one: straight, 10 mm up / two: straight, 4 mm to the right / three: straight, 12 mm down / four: straight, 4 mm to the left / five: straight, down"), ["p's five would go 2 mm the other way, and is said to go down. [lines 8, 3]"]],
    [pushed("one: straight, 10 mm up / two: straight, 10 mm to the right and 10 mm down / three: straight, 10 mm up / four: straight, to the left and down"), ["p's two and four cross, touch or go back over each other, so the outline does not go round one thing. [lines 5, 7]"]],
    [pushed("one: straight, 10 mm up / two: straight, 5 mm down / three: straight, 10 mm to the right / four: straight, to the left and down"), ["p's one and two turn right back where they meet, so the outline is as thin as nothing there. [lines 4, 5]"]],
    [upright("starts 4 mm from the axis / one: straight, 5 mm in / two: straight, 4 mm up / three: straight, 5 mm out / four: straight, down"), ["p's one would go over the axis that p is spun round. [line 5]"]],
    [upright("starts on the axis / one: straight, 5 mm out / two: straight, 4 mm up / three: straight, 5 mm in / four: straight, 4 mm down"), ["p's four lies on the axis, so it makes no side. Leave it out: an outline that starts on the axis ends there. [line 8]"]],
    [upright("starts on the axis / one: straight, 5 mm out / two: straight, 4 mm up / three: straight, 5 mm in / four: straight, 4 mm out and 3 mm up / five: straight, in"), ["The outline of p comes to the axis where four starts, which is before its end. It can only start and end there. [line 8]"]],
  ],
  "a line as a place": [
    [beside("its bottom touches p's two"), [`"its bottom touches p's two" cannot be read: p's two is a line of an outline, and this version does not work out which way that faces. Say "is level with". [line 9]`]],
    [beside("its bottom is level with p's lip"), [`"its bottom is level with p's lip" cannot be read: p's lip slopes, so it is not in one place in any direction. [line 9]`]],
    [beside("its bottom is level with p's one"), [`"its bottom is level with p's one" cannot be read: q's bottom and p's one do not lie the same way, so they cannot be level. [line 9]`]],
    [beside("its bottom is 3 mm above p's one"), [`"its bottom is 3 mm above p's one" cannot be read: "above" is said of places that lie up and down, and p's one does not. [line 9]`]],
    [beside("its bottom is 3 mm inside p's two"), [`"its bottom is 3 mm inside p's two" cannot be read: a line has no inside. Say in which direction, as in "3 mm above p's two". [line 9]`]],
    [beside("its bottom is level with p's lop"), [`"its bottom is level with p's lop" cannot be read: "lop" is not a side of p. Its lines are one, two and lip, and it has left, right, front, back, bottom and top, which are as far as it goes each way. Is it "lip" that is meant? [line 9]`]],
  ],
  "what this version does not do with it": [
    [`${pushed("one: straight, up / over: an arc, 12 mm to the right, tangent to one / other: straight, down / under: straight, to the left")}  its top and bottom are level with q's\n  its left is 10 mm right of q's axis\n  its front is level with q's front\npart q: a cylinder, 10 mm across, 5 mm long, lying front to back\n  allowance: 0 to +0.5 mm across\nmust hold:\n  p's top is at least 4 mm above q's axis, at every allowance`, ["With q 0.5 mm more across, the lines of p go further or less far. This version tries allowances only where every outline stays as it is drawn. [lines 12, 3]"]],
    [pushed("one: straight, 10 mm up / two: straight, 4 mm to the right / three: straight, to the left and down / allowance: 0 to 1 mm deep"), ["This version reads an allowance of a box, a ball and a cylinder, and p is an outline. [line 7]"]],
    [`${pushed("one: straight, 10 mm up / two: straight, 4 mm to the right / three: straight, to the left and down")}  round the edge where p's one meets p's two: 1 mm`, ["This version rounds the edges of a box, and p is an outline that is pushed. [line 7]"]],
    [beside("its bottom touches p's top\n  hinged to p: about p's top back edge, its front moving up\n    called lift, from 0° to 90°"), ["This version turns only what is made of boxes, and whole balls, and looks for overlap only with those. p is made from an outline. [lines 10, 3]"]],
  ],
};
for (const [what, all] of Object.entries(cases)) test(`said of ${what}`, () => { for (const [body, expected] of all) assert.deepEqual(told(model(body)), expected, body); });

test("what goes round and is no fault: a disc of two arcs, a ring, and a slot with no ends", () => {
  const disc = made(run(model(pushed("one: an arc, 10 mm up, starting to the left / two: an arc, 10 mm down, starting to the right"))));
  near(disc.volume, Math.PI * 25 * 5, "disc");
  const ring = made(run(model(part("spun round, lying front to back", "starts 20 mm from the axis / one: an arc, 6 mm out, starting to the back / two: an arc, 6 mm in, starting to the front"))));
  near(ring.volume, Math.PI * 9 * 2 * Math.PI * 23, "ring");
  assert.deepEqual(whole(ring.box.to), [52, 6, 52]);
  const slot = "part p: a box, 40 mm wide, 20 mm deep, 10 mm high\n  cut slot: an outline pushed up, endless\n    near: straight, 10 mm to the right\n    bend: an arc, 6 mm to the back, tangent to near\n    far: straight, to the left\n    turn: an arc, 6 mm to the front, tangent to far and near\n    it is centred on p, left to right and front to back";
  near(made(run(model(slot))).volume, (800 - 60 - Math.PI * 9) * 10, "slot");
});
