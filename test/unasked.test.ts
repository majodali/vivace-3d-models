// What was not looked at is told, and changes no verdict (G20).

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../src/check.ts";
import { read } from "../src/read.ts";
import { asSaid, tell } from "../src/tell.ts";

const cabinet = readFileSync(new URL("../trials/comparison-2/answers/3d-smaller-1/final/wall-cabinet.3d", import.meta.url), "utf8");
const of = (source: string) => {
  const f = read(source);
  assert.deepEqual(f.problems, []);
  const r = check(f.models, f.models[0]!.name);
  return { r, first: tell(r, source).split("\n")[0], looks: r.unasked!.looks.map((l) => l.what), asks: r.unasked!.looks.flatMap((l) => l.ask ?? []) };
};
const asking = (...lines: string[]) => cabinet.replace("    no parts float\n", lines.map((l) => `    ${l}\n`).join(""));

test("a cabinet whose doors were not looked at as they turn", () => {
  const { r, first, looks } = of(cabinet);
  assert.equal(first, "Wall cabinet: sound, but 1 thing was not looked at");
  assert.deepEqual(looks, ["whether parts overlap as left angle and right angle turn, alone or together"]);
  assert.deepEqual(r.unasked!.limits, [
    { what: "width and shelves at other values than those written", ask: "give one a range" },
    { what: "whether the size of a part and the distance between parts are as you want", ask: "give a limit" }]);
  assert.ok(asSaid(r));
});

test("asked at one angle, or of each hinge alone, the rest is still not looked at", () => {
  const both = "whether parts overlap as left angle and right angle turn";
  assert.equal(of(asking("no parts float", "no parts overlap, at left angle 90°")).looks[0], `${both}, alone or together`);
  assert.equal(of(asking("no parts float", "no parts overlap, at every left angle")).looks[0], `${both}, alone or together`);
  assert.equal(of(asking("no parts float", "no parts overlap, at every left angle", "no parts overlap, at every right angle")).looks[0], `${both} together`);
  const keepsake = readFileSync(new URL("../examples/keepsake-box.3d", import.meta.url), "utf8");
  assert.equal(of(keepsake.replace("at every lid angle", "at lid angle 90°")).looks[0], "whether parts overlap as lid angle goes from 0° to 100°, other than at 90°");
});

test("what it says to ask can be asked, word for word, and is then no longer told", () => {
  const { asks } = of(cabinet.replace("    no parts float\n", "    space is more than 0 mm\n"));
  assert.deepEqual(asks, ["no parts overlap, at every left angle and right angle", "no parts float"]);
  const all = of(asking(...asks));
  assert.deepEqual(all.asks, []);
  assert.equal(all.first, "Wall cabinet: not sound"); // the doors go into the body
});

test("with nothing left to look at, it is sound and no more is said", () => {
  const box = "model Box\n  part body: a box, 10 mm wide, 10 mm deep, 10 mm high\n";
  assert.equal(of(box).first, "Box: sound");
  const keepsake = readFileSync(new URL("../examples/keepsake-box.3d", import.meta.url), "utf8");
  assert.equal(of(keepsake).first, "Keepsake box: sound, but 1 thing was not looked at");
  assert.equal(of(keepsake.replace("  must hold:\n", "  must hold:\n    no parts float\n")).first, "Keepsake box: sound");
});
