// The checks a model can ask for: nothing floats, limits on measures and on places, and
// the range of a size. What is found is pinned, and tried against OpenCascade.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { box, gap, type V } from "../by-hand/kernel.ts";
import { check } from "../src/check.ts";
import { Fraction } from "../src/fraction.ts";
import { read } from "../src/read.ts";
import { groups, meeting, type Solid } from "../src/solids.ts";
import { lines } from "../src/tell.ts";
import { readAmount } from "../src/units.ts";

const steps = (must: string, more = "", sizes = "") => `model Steps
  sizes:
    climb: 1400 mm
    treads: 7${sizes}
    rise: worked out
  made of: oak, 700 kg/m3
  part floor: a box, 1 m wide, 4 m deep, 150 mm high
  part landing: a box, 1 m wide, 1.2 m deep, 150 mm high
    its left and back are level with the floor's
    its top is climb above the floor's top
  part tread {n}, for n from 1 to treads: a box, 1 m wide, 300 mm deep, 40 mm high
    its left is level with the floor's left
  relations:
    tread 1's top is rise above the floor's top
    tread {n}'s top is rise above tread {n - 1}'s top, for n from 2 to treads
    tread {n}'s front is 260 mm behind tread {n - 1}'s front, for n from 2 to treads
    the landing's top is rise above the last tread's top
    the last tread's back is level with the landing's front
${more}  must hold:
    ${must}
`;
const run = (source: string) => {
  const f = read(source);
  assert.deepEqual(f.problems, []);
  return check(f.models, "Steps");
};

test("what is asked is answered, and with the number", () => {
  const cases: [must: string, holds: boolean, found: string][] = [
    ["no parts float", false, "landing, tread 1 and 6 more float: nothing links them to floor"],
    ["overall height is at most 1.8 m", true, "overall height is 1.55 m"],
    ["overall height is at most 1500 mm", false, "overall height is 1550 mm, and must be at most 1500 mm"],
    ["mass is at most 604.8 kg", true, "mass is 604.8 kg"],
    ["mass is less than 604.8 kg", false, "mass is 604.8 kg, and must be less than 604.8 kg"],
    ["the floor's volume is at least 1 m3", false, "floor's volume is 0.6 m3, and must be at least 1 m3"],
    ["every part is at most 4 m long", true, "floor is 4 m long"],
    ["every part is at most 2400 mm long", false, "floor is 4000 mm long, and must be at most 2400 mm"],
    ["every part is at least 40 mm high", true, "tread 1 is 40 mm high"],
    ["every part is at most 100 mm high", false, "floor is 150 mm high, and must be at most 100 mm; the same goes for landing"],
    ["the landing is 1.2 m deep", true, "landing is 1.2 m deep"],
    ["tread 1's front is behind the floor's front", true, "tread 1's front is 940 mm behind floor's front"],
    ["the last tread's top is above the landing's top", false, "tread 7's top is 175 mm below landing's top, and must be above it"],
    ["the last tread's back is behind the landing's front", false, "tread 7's back is level with landing's front, and must be behind it"],
    ["tread 1's front is at least 940 mm behind the floor's front", true, "tread 1's front is 940 mm behind floor's front"],
    ["tread 1's front is more than 940 mm behind the floor's front", false, "tread 1's front is 940 mm behind floor's front, and must be more than 940 mm behind it"],
    ["tread 1 is at least 150 mm inside the floor's front and back", true, "it is so"],
    ["the landing is at least 10 mm inside the floor's front and back", false, "landing's back is 0 mm inside floor's back, and must be at least 10 mm inside it"],
    ["tread 1's bottom is at least 5 mm inside the floor's top", false, "tread 1's bottom is 135 mm outside floor's top, and must be at least 5 mm inside it"],
    ["overall height is at most 1.5 m", false, "overall height is 1.55 m, and must be at most 1.5 m"],
    ["tread 1 is at least 100 mm from the floor", true, "tread 1 is 135 mm from floor"],
    ["tread 1 is 135 mm from tread 2", true, "tread 1 is 135 mm from tread 2"],
    ["tread 1 is at most 300 mm from tread 3", false, "tread 1 is about 380.132 mm from tread 3, and must be at most 300 mm"],
  ];
  for (const [must, holds, found] of cases) {
    const [c] = run(steps(must)).mustHold;
    assert.deepEqual([c!.holds, c!.found], [holds, found], must);
  }
});

test("may float: the parts named, and no others", () => {
  assert.equal(run(steps("no parts float", "  may float: landing, each tread\n")).verdict, "sound");
  assert.equal(run(steps("no parts float", "  may float: each tread\n")).mustHold[0]!.found, "landing floats: nothing links it to floor");
  const f = read(steps("no parts float", "  may float: landings\n"));
  assert.deepEqual(check(f.models, "Steps").problems.map((p) => p.text + lines(p.at)), [`There is no part called "landings". Is it "landing" that is meant? [line 19]`]);
});

test("a face against a face is a link, and an edge along an edge is not", () => {
  const s = (at: V, size: V): Solid => {
    const [x, y, z] = at.map((from, i): [Fraction, Fraction] => [Fraction.of(from), Fraction.of(from + size[i]!)]) as [Solid["box"]["x"], Solid["box"]["y"], Solid["box"]["z"]];
    return { box: { x, y, z }, ball: false, cuts: [] };
  };
  const a = s([0, 0, 0], [10, 10, 10]);
  assert.equal(meeting(a, s([10, 9, 9], [5, 5, 5])).touch, true);
  assert.equal(meeting(a, s([10, 10, 0], [5, 5, 5])).touch, false, "an edge");
  assert.equal(meeting(a, s([10, 10, 10], [5, 5, 5])).touch, false, "a corner");
  assert.equal(meeting(a, s([11, 0, 0], [5, 5, 5])).touch, false, "a millimetre away");
  const row = [s([0, 0, 0], [1, 1, 1]), s([2, 0, 0], [1, 1, 1]), s([1, 0, 0], [1, 1, 1]), s([9, 0, 0], [1, 1, 1])];
  assert.deepEqual(groups(row, (p, q) => meeting(p, q).touch).map((g) => g.map((p) => row.indexOf(p))), [[0, 1, 2], [3]]);
});

test("how far apart two parts are is what OpenCascade says", () => {
  let seed = 11;
  const pick = (from: number, to: number) => from + ((seed = (seed * 48271) % 2147483647) % (to - from + 1));
  for (let i = 0; i < 40; i++) {
    const [a, b] = [0, 1].map((): V => [pick(5, 90), pick(5, 90), pick(5, 90)]) as [V, V];
    const at: V = [pick(-150, 150), pick(-150, 150), pick(-150, 150)];
    const way = (n: number, more: string, less: string) => `${Math.abs(n)} mm ${n < 0 ? less : more}`;
    const f = read(`model M
  part block: a box, ${a[0]} mm wide, ${a[1]} mm deep, ${a[2]} mm high
  part brick: a box, ${b[0]} mm wide, ${b[1]} mm deep, ${b[2]} mm high
    its left is ${way(at[0], "right of", "left of")} the block's left
    its front is ${way(at[1], "behind", "in front of")} the block's front
    its bottom is ${way(at[2], "above", "below")} the block's bottom
  expect:
    the block is ${gap(box([0, 0, 0], a), box(at, b)).toFixed(3)} mm from the brick
`);
    const [c] = check(f.models, "M").expected;
    assert.ok(c!.holds, c!.found);
  }
});

test("a range is tried at its ends, between them, and together with the others", () => {
  const ranged = steps("rise is at most 200 mm", "", ", from 7 to 9").replace("climb: 1400 mm", "climb: 1400 mm, from 1000 to 1600 mm");
  const ok = run(ranged);
  assert.deepEqual([ok.verdict, ok.ranges!.tried], ["sound", 18]); // 3 climbs by 3 treads, and 9 more climbs between
  const r = run(ranged.replace("200 mm", "190 mm"));
  assert.equal(r.verdict, "not sound");
  assert.deepEqual(r.problems.map((p) => p.text + lines(p.at)), ["With climb: 1600 mm: rise is 200 mm, and must be at most 190 mm. 1 more of the 18 versions tried fails as well. [lines 3, 20]"]);
  const f = read(ranged);
  const to = (value: string) => check(f.models, "Steps", [{ size: "climb", to: readAmount(value.split(" "))!, at: 0 }]);
  assert.deepEqual(to("1700 mm").problems.map((p) => p.text), [`"climb" can be from 1000 mm to 1600 mm, and is given 1700 mm.`]);
  assert.equal(to("1600 mm").verdict, "sound");
  assert.deepEqual(read(ranged.replace("from 7 to 9", "from 8 to 9")).problems.map((p) => p.text), ["treads is 7, which is not from 8 to 9."]);
});

test("a limit tests, and settles nothing", () => {
  const of = (line: string) => {
    const f = read(steps("rise is 175 mm").replace("  relations:\n", `  relations:\n    ${line}\n`));
    return check(f.models, "Steps").problems.map((p) => p.text);
  };
  const open = (how: string) => [`A relation settles something, and "${how}" leaves it open. Put this under "must hold:" to have it tested.`];
  assert.deepEqual(of("tread 1's front is at least 1 m behind the floor's front"), open("at least"));
  assert.deepEqual(of("tread 1's front is behind the floor's front"), open("behind"));
  assert.deepEqual(of("no parts float"), [`"no parts float" does not say where anything is. Put it under "must hold:" to have it tested.`]);
  assert.deepEqual(of("overall height is 1.6 m"), ["This version does not work a size out from how big the whole is."]);
  assert.deepEqual(of("tread 1 is 135 mm from the floor"), ["This version does not work out a place from a distance with no direction."]);
});

test("the armchair asks that nothing floats", () => {
  const f = read(readFileSync(new URL("../examples/armchair.3d", import.meta.url), "utf8"));
  assert.ok(check(f.models, "Armchair").mustHold.some((c) => c.text === "no parts float" && c.holds));
});
