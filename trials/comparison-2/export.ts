// node export.ts FILE.3d '{"length": 620, "lid angle": 70}'
// What our tool works out, in the shape that key/key.py uses, for mark.py. Turns are as matrices.

import { readFileSync } from "node:fs";
import { fileURLToPath } from "node:url";
import { check } from "../../src/check.ts";
import type { Angles } from "../../src/motion.ts";
import { read } from "../../src/read.ts";
import { axes, type Box } from "../../src/solids.ts";
import { readAmount } from "../../src/units.ts";

export interface Made { add: (string | number)[][]; cut: (string | number)[][]; matrix?: number[][] }

export function made(source: string, asked: Record<string, number>): { error: string } | { verdict: string; problems: string[]; parts: Record<string, Made> } {
  const { models, problems } = read(source);
  if (problems.length) return { error: `cannot be read: ${problems[0]!.text}` };
  const angles: Angles = {};
  const changes = Object.entries(asked).flatMap(([name, v]) => {
    if (models[0]!.parts.some((p) => p.joints.some((j) => j.hinge?.called === name))) return (angles[name] = readAmount([`${v}°`])!.value), [];
    const given = models[0]!.sizes.find((s) => s.name === name)?.given;
    return [{ size: name, to: readAmount(given?.kind === "count" ? [String(v)] : [String(v), "mm"])!, at: 0 }];
  });
  const r = check(models, models[0]!.name, changes);
  if (!r.worked) return { error: `${r.verdict}: ${r.problems[0]?.text}` };
  const box = (b: Box) => ["box", ...axes.map((x) => b[x][0].toNumber()), ...axes.map((x) => b[x][1].sub(b[x][0]).toNumber())];
  const turns = r.motion?.turns(angles);
  return {
    verdict: r.verdict, problems: r.problems.map((p) => p.text),
    parts: Object.fromEntries(r.worked.parts.map(({ part, solid }) => {
      const t = turns?.(part.name);
      return [part.name, {
        add: [solid.ball ? ["ball", ...axes.map((a) => solid.box[a][0].add(solid.box[a][1]).toNumber() / 2), solid.box.x[1].sub(solid.box.x[0]).toNumber()] : box(solid.box)],
        cut: solid.steps.slice(1).flatMap((s) => (s.do === "cut" ? [box(s.form.box)] : [])),
        ...(t ? { matrix: t.m.map((row, i) => [...row, t.t[i]!].map((v) => v.toNumber())) } : {}),
      }];
    })),
  };
}

if (process.argv[1] === fileURLToPath(import.meta.url)) {
  const [file, asked = "{}"] = process.argv.slice(2);
  console.log(JSON.stringify(made(readFileSync(file!, "utf8"), JSON.parse(asked) as Record<string, number>)));
}
