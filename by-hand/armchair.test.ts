import assert from "node:assert/strict";
import { test } from "node:test";
import { armchair } from "./armchair.ts";
import { overall, overlap, says } from "./kernel.ts";

test("overall, the seat, and no overlap", () => {
  overall(...Object.values(armchair)).forEach((x, i) => says(["780", "750", "900"][i]!, x));
  says("510", overall(armchair.seat)[0]);
  const parts = Object.values(armchair);
  for (const [i, a] of parts.entries()) for (const b of parts.slice(i + 1)) assert.ok(overlap(a, b) < 1e-6);
});
