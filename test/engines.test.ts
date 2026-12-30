// What the engine makes, against numbers worked out by hand and against a second engine that shares no code with it.

import assert from "node:assert/strict";
import { test } from "node:test";
import { manifold } from "../src/engines/manifold.ts";
import { opencascade } from "../src/engines/opencascade.ts";
import { Fraction } from "../src/fraction.ts";
import { axes, type Box, type Form, pieces, round as around, solidOf, type Step, surface, volume } from "../src/solids.ts";

const [full, second] = [await opencascade(), await manifold(256)];
const box = (text: string): Box => Object.fromEntries(text.split(" ").map((e, i) => [axes[i]!, (e.includes("..") ? e.split("..") : [e, e]).map((x) => Fraction.of(Number(x)))])) as unknown as Box;
/** "cut cylinder z 0..5 0..5 -10..90", "round x 0..60 45 5 by 4" */
const step = (line: string): Step => {
  const [does, what, ...rest] = line.split(" ") as [Step["do"], string, ...string[]];
  if (does === "round") return { do: does, along: what as "x", edge: box(rest.slice(0, 3).join(" ")), by: Fraction.of(Number(rest[4])) };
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

test("a rounding that would need more said is refused", () => {
  const block = "start box 0..100 0..60 0..20";
  assert.equal(same([block, "round x 0..100 0 20 by 5", "round z 0 0 0..20 by 5"]), "runs", "it would round what goes on from it too");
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
