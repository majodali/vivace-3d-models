// What the engine makes, against numbers worked out by hand and against a second engine that shares no code with it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { looks } from "../by-hand/outlines.ts";
import { manifold } from "../src/engines/manifold.ts";
import { opencascade } from "../src/engines/opencascade.ts";
import { Fraction } from "../src/fraction.ts";
import { axes, type Box, type Edge, type Form, pieces, round as around, solidOf, type Step, surface, volume } from "../src/solids.ts";

const [full, second] = [await opencascade(), await manifold(256)];
const box = (text: string): Box => Object.fromEntries(text.split(" ").map((e, i) => [axes[i]!, (e.includes("..") ? e.split("..") : [e, e]).map((x) => Fraction.of(Number(x)))])) as unknown as Box;
/** The four edges round a side of a box: "round top of 0..40 0..30 0..20 by 5". And "all" for the twelve. */
function edgesOf(which: string, of: string): Edge[] {
  const b = box(of);
  return axes.flatMap((along) => {
    const [u, v] = axes.filter((x) => x !== along) as ["x", "y"];
    return ([0, 1] as const).flatMap((i) => ([0, 1] as const).flatMap((k): Edge[] => {
      const names = [[u, i], [v, k]].map(([x, end]) => ({ x: ["left", "right"], y: ["front", "back"], z: ["bottom", "top"] })[x as "x"][end as 0]);
      const round = which === "all" ? [u, v] : [u, v].filter((_, n) => which === names[n]);
      return which === "all" || which === names.join("-") || round.length ? [{ along, box: { ...b, [u]: [b[u][i], b[u][i]], [v]: [b[v][k], b[v][k]] }, ...(round.length ? { round } : {}) }] : [];
    }));
  });
}
/** "cut cylinder z 0..5 0..5 -10..90", "round x 0..60 45 5 by 4", and of several edges "round front-top left-top of 0..40 0..30 0..20 by 4" */
const step = (line: string): Step => {
  const [does, what, ...rest] = line.split(" ") as [Step["do"], string, ...string[]];
  if (does === "round") {
    const by = Fraction.of(Number(rest.at(-1)));
    const [names, of] = line.slice(6).split(" by ")[0]!.split(" of ") as [string, string?];
    return { do: does, by, edges: of ? names.split(" ").flatMap((n) => edgesOf(n, of)) : [{ along: what as "x", box: box(rest.slice(0, 3).join(" ")) }] };
  }
  const along = what === "cylinder" ? { along: rest.shift() as "x" } : {};
  return { do: does, form: { kind: what as Form["kind"], box: box(rest.join(" ")), ...along } };
};
const solid = (...lines: string[]) => solidOf(lines.map(step));
const near = (a: number, b: number, what: string, off = 1e-6) => assert.ok(Math.abs(a - b) <= Math.abs(b) * off, `${what}: ${a}, and ${b}`);

/** Both make it, and agree. */
function same(lines: string[]): { volume: number; surface: number } | string {
  const s = solid(...lines);
  const m = full.make(s);
  if ("not" in m) return m.not;
  const o = second.measure(s)!;
  for (const what of ["volume", "surface"] as const) assert.ok(Math.abs(m[what] - o[what]) <= o.error[what] + 1e-6 * m[what], `${what} is ${m[what]} by one and ${o[what]} by the other: ${lines.join(", ")}`);
  if (!s.curved) {
    [near(volume(s).toNumber(), m.volume, "volume"), near(surface(s).toNumber(), m.surface, "surface")];
    axes.forEach((x, i) => [0, 1].forEach((k) => assert.ok(Math.abs(around(pieces(s))[x][k]!.toNumber() - [m.box.from, m.box.to][k]![i]!) < 1e-6, "the box round it")));
  }
  return m;
}

const corner = 1 - Math.PI / 4; // of a square corner, what is outside the arc
test("roundings by hand", () => {
  const block = "start box 0..100 0..60 0..20";
  const ell = [block, "add box 0..100 40..60 0..60"];
  const made = (...lines: string[]) => { const m = same(lines); assert.ok(typeof m !== "string", String(m)); return m.volume; };
  near(made(block, "round x 0..100 0 20 by 5"), 120000 - corner * 25 * 100, "an outer edge");
  near(made(block, ...["0 0", "100 0", "0 60", "100 60"].map((at) => `round z ${at} 0..20 by 5`)), 120000 - corner * 25 * 80, "four uprights");
  near(made(...ell, "round x 0..100 40 20 by 6"), 200000 + corner * 36 * 100, "an inner edge");
  near(made(...ell, "cut box 45..55 30..60 -1..61", "round x 0..100 40 20 by 6"), 186000 + corner * 36 * 90, "an inner edge that a slot goes through");
});

test("roundings that meet, by hand", () => {
  const of = "0..40 0..30 0..20";
  const block = `start box ${of}`;
  const uprights = (by: number, of_ = of) => `round left-front left-back right-front right-back of ${of_} by ${by}`;
  const made = (...lines: string[]) => { const m = same(lines); assert.ok(typeof m !== "string", `${lines.join("; ")}: ${m}`); return m.volume; };
  /** What each edge would take by itself, along all of it. */
  const alone = (r: number, long: number) => corner * r ** 2 * long;
  const two = (r: number) => (5 / 3 - Math.PI / 2) * r ** 3; // what two that meet over a sharp edge both take
  const three = (r: number) => (2 - (7 * Math.PI) / 12) * r ** 3; // and three, down to what an eighth of a ball leaves
  /** A quarter of a ring, round a corner rounded by so much, and how far in the middle of what goes is. */
  const inward = (10 - 3 * Math.PI) / (12 - 3 * Math.PI);
  const within = (corner_: number, r: number) => (Math.PI / 2) * (corner_ - inward * r) * corner * r ** 2;
  const outside = (corner_: number, r: number) => (Math.PI / 2) * (corner_ + inward * r) * corner * r ** 2;

  const front = 24000 - alone(8, 70) + two(8);
  near(made(block, `round front-top left-top of ${of} by 8`), front, "two at a corner");
  near(made(block, `round front-top of ${of} by 8`, `round left-top of ${of} by 8`), front, "the same in two steps");
  near(made(block, `round left-top of ${of} by 8`, `round front-top of ${of} by 8`), front, "and in the other order");
  // four sides of a small square, cut across: how much of a depth u the one arc is in by, times how much the other is
  const both = (a: number, b: number, n = 200000) => { let sum = 0; for (let i = 0; i < n; i++) { const u = (Math.min(a, b) * (i + 0.5)) / n; sum += (a - Math.sqrt(a * a - (a - u) ** 2)) * (b - Math.sqrt(b * b - (b - u) ** 2)); } return (sum * Math.min(a, b)) / n; };
  near(both(8, 8), two(8), "the sum in small steps", 1e-5);
  near(made(block, `round front-top of ${of} by 8`, `round left-top of ${of} by 4`), 24000 - alone(8, 40) - alone(4, 30) + both(8, 4), "one by less than the other");
  near(made(block, `round top of ${of} by 5`), 24000 - alone(5, 140) + 4 * two(5), "all round the top");
  near(made(block, `round front-top left-top left-front of ${of} by 8`), 24000 - alone(8, 90) + three(8), "three at a corner");
  near(made(block, `round all of ${of} by 5`), 24000 - alone(5, 360) + 8 * three(5), "all twelve");

  const rounded = 24000 - alone(10, 80);
  near(made(block, uprights(10), `round top of ${of} by 6`), rounded - alone(6, 60) - 4 * within(10, 6), "the top, round corners that were rounded before");
  near(made(block, uprights(10), `round top bottom of ${of} by 6`), rounded - 2 * alone(6, 60) - 8 * within(10, 6), "and the bottom");
  near(made(block, uprights(5), `round top of ${of} by 5`), 24000 - alone(5, 80) - alone(5, 100) - 4 * within(5, 5), "by as much as the corners");
  near(made(block, `round left-front of ${of} by 10`, `round top of ${of} by 6`), 24000 - alone(10, 20) - alone(6, 120) + 3 * two(6) - within(10, 6), "one of them rounded before");
  near(made(block, uprights(10), `round front-top of ${of} by 6`), rounded - alone(6, 40) + 2 * both(10, 6), "one edge alone does not go round");

  const plate = "start box -30..70 -30..60 -10..0";
  near(made(plate, `add box ${of}`, uprights(6), `round bottom of ${of} by 4`), 90000 + 24000 - alone(6, 80) + alone(4, 92) + 4 * outside(6, 4), "round the foot of a post");
  const hollow = "0..40 0..30 -5..0";
  near(made(plate, `cut box ${hollow}`, uprights(6, hollow), `round top of ${hollow} by 1`, `round bottom of ${hollow} by 3`), 84000 + alone(6, 20) - alone(1, 92) - 4 * outside(6, 1) + alone(3, 92) + 4 * within(6, 3), "the rim and the floor of a hollow");
  near(made(plate, `cut box ${hollow}`, uprights(6, hollow), `round top bottom of ${hollow} by 2`), 84000 + alone(6, 20) - 4 * outside(6, 2) + 4 * within(6, 2), "both at once");
  near(made(plate, `cut box ${hollow}`, `round bottom left-front left-back right-front right-back of ${hollow} by 4`), 84000 + alone(4, 160) - 4 * three(4), "the inner corners of a hollow");
  // the top goes round uprights that another rounding went round before it
  near(made(plate, `add box ${of}`, uprights(8), `round bottom of ${of} by 2`, `round top of ${of} by 7`), 114000 - alone(8, 80) + alone(2, 76) + 4 * outside(8, 2) - alone(7, 76) - 4 * within(8, 7), "the foot, and then the top");
});

test("round things that cross, by formula", () => {
  // A round hole right through a round post, `off` from its middle. Over the end of the hole, the post is so wide, and its side so much larger than that end.
  // Round the hole, its wall is as long as the post is wide there.
  const wide = (post: number, y: number) => 2 * Math.sqrt(post ** 2 - y ** 2);
  for (const [post, hole, off] of [[41, 6, 0], [41, 30, 0], [30, 24, 0], [20, 5, 7], [100, 3, 50]] as const) {
    let [gone, side, wall] = [0, 0, 0];
    for (let i = 0; i < 400; i++) {
      const turn = (2 * Math.PI) / 400;
      const at = (t: number) => off + hole * t * Math.sin(turn * i);
      wall += wide(post, at(1)) * hole * turn;
      for (const [t, w] of looks) {
        gone += wide(post, at(t)) * hole ** 2 * t * w * turn;
        side += 2 * ((2 * post) / wide(post, at(t))) * hole ** 2 * t * w * turn;
      }
    }
    const made = full.make(solid(`start cylinder z 0..${2 * post} 0..${2 * post} 0..200`, `cut cylinder x -10..${2 * post + 10} ${post + off - hole}..${post + off + hole} ${100 - hole}..${100 + hole}`));
    assert.ok(!("not" in made));
    near(made.volume, Math.PI * post ** 2 * 200 - gone, `${hole} through ${post}, ${off} off: volume`, 1e-8);
    near(made.surface, 2 * Math.PI * post * (200 + post) - side + wall, `${hole} through ${post}, ${off} off: surface`, 1e-7);
  }
  // of two as thick as each other, 16/3 of the radius cubed is in both
  const even = full.make(solid("start cylinder z 0..40 0..40 0..200", "cut cylinder x -10..50 0..40 80..120"));
  assert.ok(!("not" in even));
  near(even.volume, Math.PI * 400 * 200 - (16 / 3) * 8000, "as thick as each other", 1e-8);
});
test("no line is drawn where there is no edge", () => {
  // of a bar and of a hole through it, only the rings at both ends
  const { edges } = full.skin(solid("start cylinder z 0..40 0..40 0..60", "cut cylinder z 10..30 10..30 -5..90"));
  assert.ok(edges.length > 100);
  for (let i = 0; i < edges.length; i += 2) assert.ok(Math.abs(edges[i]![2] - edges[i + 1]![2]) < 1e-9);
});
test("how some roundings would meet is not said, so they are refused", () => {
  const of = "0..40 0..30 0..20";
  const block = `start box ${of}`;
  const plate = "start box -30..70 -30..60 -10..0";
  const refused: [string, ...string[]][] = [
    ["third", block, `round front-top left-top of ${of} by 5`, `round left-front of ${of} by 5`],
    ["third", block, `round left-front of ${of} by 5`, `round front-top left-top of ${of} by 5`],
    ["third", block, `round left-front of ${of} by 5`, `round front-top of ${of} by 5`, `round left-top of ${of} by 5`],
    ["tight", block, `round left-front of ${of} by 5`, `round top of ${of} by 6`],
    ["again", block, `round left-front of ${of} by 5`, `round all of ${of} by 5`],
    ["corner", plate, `add box ${of}`, `round bottom of ${of} by 4`],
    ["corner", plate, "cut box 0..40 0..30 -5..0", "round top of 0..40 0..30 -5..0 by 2"],
    ["corner", plate, `add box ${of}`, `round left-front left-bottom of ${of} by 4`],
    ["round", block, `round all of ${of} by 10`],
  ];
  for (const [why, ...lines] of refused) assert.equal(same(lines), why, lines.join("; "));
});

test("a rounding that would need more said is refused", () => {
  const block = "start box 0..100 0..60 0..20";
  assert.equal(same([block, "add box 0..100 0..60 20..30", "round z 0 0 0..20 by 5"]), "runs", "the edge is longer than what was named");
  assert.equal(same([block, "cut cylinder z 40..50 1..11 -10..90", "round x 0..100 0 20 by 5"]), "reach", "a hole is in the way");
  // it came out larger than before it was rounded, with nothing said
  assert.equal(same(["start box 0..30 0..40 0..35", "cut cylinder y 25..35 -20..90 10..20", "round z 30 40 0..35 by 2"]), "reach", "an end that is not square");
  assert.equal(same([block, "round x 0..100 0 0 by 21"]), "reach");
  assert.equal(same([block, "cut box 0..100 0..10 10..20", "round x 0..100 0 20 by 5"]), "edge");
});

test("what the engine gets wrong without a word is found", () => {
  // each of these was out, by up to half: its own test is put to each step now, and a ball is not tidied up where that spoils it
  const wrong = [
    ["start box 0..26 0..20 0..34", "add cylinder x -5..20 20..32 23..35"],
    ["start box 0..33 0..22 0..23", "add cylinder x 15..34 22..40 -7..11"],
    ["start box 0..20 0..24 0..23", "add box -5..9 -4..18 -8..0", "add cylinder x 14..44 -5..17 23..45"],
  ];
  for (const lines of wrong) assert.equal(same(lines), "fails");
  for (const lines of [["start box 0..37 0..37 0..39", "add ball 29..44 8..23 0..15"], ["start box 0..23 0..22 0..21", "add ball 19..25 5..11 11..17"]]) assert.notEqual(typeof same(lines), "string");
});

test("random parts, made by both", () => {
  let seed = 20;
  const pick = (a: number, b: number) => a + ((seed = (seed * 48271) % 2147483647) % (b - a + 1));
  const count: Record<string, number> = {};
  for (let i = 0; i < 90; i++) {
    const lines = [`start box ${[0, 1, 2].map(() => `0..${pick(4, 8) * 5}`).join(" ")}`];
    for (let k = pick(1, 3); k > 0; k--) {
      const [kind, across, along] = [["box", "box", "cylinder", "ball"][pick(0, 3)]!, pick(4, 30), pick(0, 2)];
      const ends = [0, 1, 2].map((x) => { const at = pick(-8, 30); return `${at}..${at + (kind === "ball" || (kind === "cylinder" && x !== along) ? across : pick(3, 30))}`; });
      lines.push(`${["add", "cut", "cut", "keep"][pick(0, 3)]} ${kind} ${kind === "cylinder" ? `${axes[along]} ` : ""}${ends.join(" ")}`);
    }
    const m = same(lines);
    const what = typeof m === "string" ? m : "made";
    count[what] = (count[what] ?? 0) + 1;
  }
  assert.ok(count.made! > 60 && (count.fails ?? 0) < 4, JSON.stringify(count));
});
