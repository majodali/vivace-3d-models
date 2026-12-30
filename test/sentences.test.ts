import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../src/check.ts";
import { read } from "../src/read.ts";
import { type Names, readSentence, tell } from "../src/sentence.ts";

const names = (parts: string[], sizes: string[], its?: string): Names => ({
  part: (n) => (parts.includes(n) ? n : undefined), size: (n) => sizes.includes(n), ...(its ? { its } : {}),
});
const said = (text: string, n: Names) => {
  const r = readSentence(text, n);
  return "sentence" in r ? tell(r.sentence) : r.problem;
};

test("each form, in full", () => {
  const n = names(["lid", "body", "walls"], ["wall thickness"], "lid");
  const forms: Record<string, string> = {
    "its bottom touches the body's top": "lid's bottom touches body's top",
    "its left, front and back are level with the body's": "lid's left is level with body's left; lid's front is level with body's front; lid's back is level with body's back",
    "its top is level with the body's bottom": "lid's top is level with body's bottom",
    "the lid's top is 9 mm below the walls' top": "lid's top is (9 mm) below walls's top",
    "it is wall thickness inside the body's left and right": "lid's left is (wall thickness) inside body's left; lid's right is (wall thickness) inside body's right",
    "its top is 1.5 cm outside the body's top": "lid's top is (1.5 cm) outside body's top",
    "it is centred on the body": "lid is centred on body, left to right, front to back, up and down",
    "it is centred on the body, left to right and up and down": "lid is centred on body, left to right, up and down",
    "wall thickness is at least 5 mm": "wall thickness is at least 5 mm",
  };
  for (const [text, full] of Object.entries(forms)) assert.equal(said(text, n), full);
});

test("two ways to say the same are the same, and are read only where nothing else could be meant", () => {
  const n = names(["lid", "body"], ["gap"], "lid");
  const same = (a: string, b: string) => { assert.equal(said(a, n), said(b, n)); assert.match(said(a, n), /^lid's/); };
  same("its front and back are 6 mm inside the body's front and back", "it is 6 mm inside the body's front and back");
  same("the lid's left, top and bottom are at least gap outside the body's left, top and bottom", "it is at least gap outside the body's left, top and bottom");
  same("its left and right are level with the body's left and right", "its left and right are level with the body's");
  const unclear = /it is not clear which side goes with which/;
  for (const [a, b] of [["front and back", "back and front"], ["front and back", "front"], ["left and right", "left, right and top"]]) {
    assert.match(said(`its ${a} are 6 mm inside the body's ${b}`, n), unclear);
    if (b !== "front") assert.match(said(`its ${a} are level with the body's ${b}`, n), unclear);
  }
});

test("a sentence with two readings is refused, and both are told", () => {
  const n = names(["rail", "post", "inside post"], ["gap", "gap inside"], "rail");
  assert.equal(
    said("its left is gap inside inside post's left", n),
    `"its left is gap inside inside post's left" can be read in 2 ways: "rail's left is (gap) inside inside post's left", or "rail's left is (gap inside) inside post's left".`,
  );
});

test("relations have no order: every rotation and reversal of the lines gives the same bookshelf", () => {
  const source = readFileSync(new URL("../examples/bookshelf.3d", import.meta.url), "utf8");
  const where = (change: (xs: unknown[]) => unknown[]) => {
    const { models } = read(source);
    const d = models[0]!;
    d.parts = change(d.parts) as typeof d.parts;
    for (const p of d.parts) p.relations = change(p.relations) as typeof p.relations;
    d.relations = change(d.relations) as typeof d.relations;
    d.sizes = change(d.sizes) as typeof d.sizes;
    const r = check(models, "Bookshelf");
    assert.equal(r.verdict, "sound");
    return Object.fromEntries(r.worked!.parts.map((p) => [p.part.name, JSON.stringify(Object.values(p.box).flat().map((f) => f.toNumber()))]).sort());
  };
  const as = where((xs) => xs);
  assert.deepEqual(where((xs) => xs.toReversed()), as);
  for (let k = 1; k < 4; k++) assert.deepEqual(where((xs) => [...xs.slice(k % xs.length), ...xs.slice(0, k % xs.length)]), as);
});
