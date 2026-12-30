// node trials/comparison-1/mark.ts FOLDER [PYTHON]
//
// Marks the models in a folder against key/key.ts: every part there, by its name, with each
// side in its place to 0.01 mm. Where the whole thing is, is not marked. PYTHON is one that
// has CadQuery, and is needed for .py files.

import { execFileSync } from "node:child_process";
import { existsSync, readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "../../src/check.ts";
import { read } from "../../src/read.ts";
import { readAmount } from "../../src/units.ts";
import { type Box, right } from "./key/key.ts";

export type Parts = Record<string, Box>;

/** Each part from the corner of it all. */
function settled(parts: Parts): Parts {
  const least = [0, 1, 2].map((i) => Math.min(...Object.values(parts).map((b) => b[i]!)));
  return Object.fromEntries(Object.entries(parts).map(([n, b]) => [n, b.map((v, i) => v - (least[i] ?? 0)) as Box]));
}

export function from3d(file: string, sizes: Record<string, number>): Parts | string {
  const { models, problems } = read(readFileSync(file, "utf8"));
  if (problems.length) return `cannot be read: ${problems[0]!.text}`;
  const changes = Object.entries(sizes).map(([size, v]) => {
    const given = models[0]!.sizes.find((s) => s.name === size)?.given;
    return { size, to: readAmount(given?.kind === "count" ? [String(v)] : [String(v), "mm"])!, at: 0 };
  });
  const r = check(models, models[0]!.name, changes);
  if (!r.worked) return `${r.verdict}: ${r.problems[0]?.text}`;
  return Object.fromEntries(r.worked.parts.map(({ part, box: { x, y, z } }) =>
    [part.name, [x[0], y[0], z[0], x[1].sub(x[0]), y[1].sub(y[0]), z[1].sub(z[0])].map((f) => f.toNumber()) as Box]));
}

export function fromPython(python: string, file: string, sizes: Record<string, number>): Parts | string {
  const args = Object.entries(sizes).map(([k, v]) => `${k.replaceAll(" ", "_")}=${v}`);
  try {
    const out = execFileSync(python, [fileURLToPath(new URL("show.py", import.meta.url)), file, "--json", ...args], { encoding: "utf8", stdio: ["ignore", "pipe", "pipe"] });
    const all = Object.entries(JSON.parse(out) as Record<string, { box: Box; whole: boolean }>);
    const odd = all.find(([, p]) => !p.whole);
    return odd ? `${odd[0]} is not a box` : Object.fromEntries(all.map(([n, p]) => [n, p.box]));
  } catch (e) {
    return `does not run: ${String((e as { stderr?: string }).stderr ?? e).trim().split("\n").at(-1)}`;
  }
}

/** What is wrong, or nothing. */
export function compare(got: Parts | string, want: Parts): string {
  if (typeof got === "string") return got;
  const missing = Object.keys(want).filter((n) => !got[n]);
  const more = Object.keys(got).filter((n) => !want[n]);
  if (missing.length || more.length) return [missing.length ? `missing ${missing.join(", ")}` : "", more.length ? `not asked for ${more.join(", ")}` : ""].filter(Boolean).join("; ");
  const [g, w] = [settled(got), settled(want)];
  const off = Object.keys(w).filter((n) => w[n]!.some((v, i) => Math.abs(v - g[n]![i]!) > 0.01));
  return off.length ? `wrong: ${off.map((n) => `${n} is [${g[n]!.map((v) => +v.toFixed(2))}], not [${w[n]!.map((v) => +v.toFixed(2))}]`).join("; ")}` : "";
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [folder, python = "python3"] = process.argv.slice(2);
  for (const [thing, k] of Object.entries(right))
    for (const change of [{}, ...k.changed]) {
      const file = ["3d", "py"].map((e) => `${folder}/${thing}.${e}`).find(existsSync);
      const sizes = change as Record<string, number>;
      const why = file ? compare(file.endsWith(".3d") ? from3d(file, sizes) : fromPython(python, file, sizes), k.parts({ ...k.given, ...sizes })) : "no file";
      console.log(`${why ? "WRONG" : "right"}  ${thing}${Object.keys(sizes).length ? ` with ${Object.entries(sizes).map(([n, v]) => `${n} ${v}`).join(", ")}` : ""}${why ? `: ${why}` : ""}`);
    }
}
