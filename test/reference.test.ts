// docs/reference.md is true: its file is sound, and its sentences are read.

import assert from "node:assert/strict";
import { readFileSync } from "node:fs";
import { test } from "node:test";
import { check } from "../src/check.ts";
import { opencascade } from "../src/engines/opencascade.ts";
import { read } from "../src/read.ts";
import { readSentence } from "../src/sentence.ts";
import { asSaid } from "../src/tell.ts";

const doc = readFileSync(new URL("../docs/reference.md", import.meta.url), "utf8");

test("the file it shows says only what is so", async () => {
  const source = /```\n(# A remark[\s\S]*?)```/.exec(doc)![1]!;
  const { models, problems } = read(source);
  assert.deepEqual(problems, []);
  assert.deepEqual(models.map((m) => m.name), ["Rack", "Low rack", "Tin", "Hook"]);
  const full = await opencascade();
  for (const m of models) {
    const r = check(models, m.name, [], { full });
    assert.equal(r.verdict, "sound", r.problems.map((p) => p.text).join());
    for (const c of [...r.mustHold, ...r.expected, ...r.refused]) assert.ok(c.holds, `${c.text}: ${c.found}`);
  }
});

test("the outlines it shows are sound, and as large as it says", async () => {
  const source = /```\n(model Knob[\s\S]*?)```/.exec(doc)![1]!;
  const { models, problems } = read(source);
  assert.deepEqual(problems, []);
  const full = await opencascade();
  for (const m of models) assert.ok(asSaid(check(models, m.name, [], { full })), m.name);
  // what is under the dome is a disc 4 mm high and a cap of a ball, 30 mm wide and 6 mm high
  assert.match(source, new RegExp(`volume is ${((Math.PI * 15 ** 2 * 4) + (Math.PI * 6 * (3 * 15 ** 2 + 6 ** 2)) / 6).toFixed(1)} mm3`));
});

test("each sentence it shows is read", () => {
  const table = doc.slice(doc.indexOf("## Sentences"), doc.indexOf("**At an angle.**"));
  const said = [...table.matchAll(/`([^`\n]*)`/g)].map((m) => m[1]!).filter((t) => /\S (is|are|touches|overlap|float)\b/.test(t));
  assert.ok(said.length >= 15);
  for (const text of said) {
    const r = readSentence(text, { part: (n) => (["A", "B"].includes(n) ? n : undefined), size: (n) => n === "gap", kind: () => (/'s (axis|side) /.test(text) || /'s axis$/.test(text) ? "cylinder" : "ball"), along: () => "y" });
    assert.ok("sentence" in r, `${text}: ${"problem" in r ? r.problem : ""}`);
  }
});

test("a reason is right to the digits it is written with", () => {
  const reason = (because: string) => {
    const f = read(readFileSync(new URL("../examples/bookshelf.3d", import.meta.url), "utf8")
      .replace("with shelves: 8", "with shelves: 9").replace("because: gap is 228 mm", `because: gap is ${because}`));
    return check(f.models, "Bookshelf").refused[0]!.holds; // the gap is 197.25 mm
  };
  assert.deepEqual(["197.25 mm", "197.3 mm", "197 mm", "198 mm", "228 mm"].map(reason), [true, true, true, false, false]);
});
