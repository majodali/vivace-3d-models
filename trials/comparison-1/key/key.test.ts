// The key by arithmetic and the key as models agree, and the marking tells right from wrong.

import assert from "node:assert/strict";
import { mkdtempSync, readFileSync, writeFileSync } from "node:fs";
import { tmpdir } from "node:os";
import { join } from "node:path";
import { test } from "node:test";
import { fileURLToPath } from "node:url";
import { compare, from3d } from "../mark.ts";
import { right } from "./key.ts";

const file = (name: string): string => fileURLToPath(new URL(`${name}.3d`, import.meta.url));

for (const [thing, k] of Object.entries(right))
  test(thing, () => {
    for (const change of [{}, ...k.changed] as Record<string, number>[])
      assert.equal(compare(from3d(file(thing), change), k.parts({ ...k.given, ...change })), "");
  });

test("what is wrong is marked wrong", () => {
  const folder = mkdtempSync(join(tmpdir(), "mark-"));
  const marked = (thing: string, from: string, to: string) => {
    const text = readFileSync(file(thing), "utf8");
    assert.ok(text.includes(from));
    writeFileSync(join(folder, "x.3d"), text.replace(from, to));
    const k = right[thing]!;
    return compare(from3d(join(folder, "x.3d"), {}), k.parts(k.given));
  };
  assert.match(marked("sofa", "left and right: its own", "left and right: as you face it"), /^wrong: .*footrest/); // in a mirror
  assert.match(marked("table", "front is 10 mm behind", "front is 9.9 mm behind"), /^wrong: front rail is/);
  assert.match(marked("chest", "part back panel", "part rear panel"), /^cannot be read|missing back panel; not asked for rear panel/);
  assert.match(marked("steps", "    the landing's top is rise above the last tread's top\n", ""), /^open/);
});

test("what the builders wrote is still read, and still right", () => {
  for (const who of ["3d-larger", "3d-smaller-1", "3d-smaller-2"])
    for (const draft of ["first", "final"])
      for (const [thing, k] of Object.entries(right))
        for (const change of [{}, ...k.changed] as Record<string, number>[])
          assert.equal(compare(from3d(fileURLToPath(new URL(`../answers/${who}/${draft}/${thing}.3d`, import.meta.url)), change), k.parts({ ...k.given, ...change })), "", `${who}, ${draft}, ${thing}`);
});
