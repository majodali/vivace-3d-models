// A report as text.

import { type Checked, type Report, sayBox, sayChanges, sayOverall } from "./check.ts";
import type { Problem } from "./outline.ts";
import { say } from "./units.ts";
import { axes, endOf } from "./work.ts";

export const lines = (at: number[]): string => {
  const ls = [...new Set(at)].filter((l) => l > 0);
  return ls.length ? ` [line${ls.length > 1 ? "s" : ""} ${ls.join(", ")}]` : "";
};
export const problem = (p: Problem): string => `  - ${p.text}${lines(p.at)}`;
const tried = (c: Checked): string => `  ${c.holds ? "yes" : "NO "}  ${c.text}${c.holds ? `   (${c.found})` : `: ${c.found}${lines([c.at])}`}`;

/** Is everything as the file says it is? */
export const asSaid = (r: Report): boolean => r.verdict === "sound" && [...r.expected, ...r.refused].every((c) => c.holds);

/** With `parts`, also how big each part is and where. */
export function tell(r: Report, source: string, parts = false): string {
  const out = [`${r.name}${r.changes.length ? `, ${sayChanges(r.changes)}` : ""}: ${r.verdict}`];
  if (r.problems.length) out.push("", "Problems", ...r.problems.map(problem));
  if (r.verdict === "contradiction") {
    const text = source.split("\n");
    out.push("", ...r.problems[0]!.at.map((l) => `  ${String(l).padStart(4)}  ${text[l - 1]!.trim()}`));
  }
  const w = r.worked;
  if (w && r.model) {
    out.push("", "Worked out");
    for (const s of w.sizes) if (!s.given) out.push(`  ${s.name} is ${say(s.value, s.unit)}${lines(s.from)}`);
    out.push(`  overall: ${sayOverall(w, "mm")}`);
    if (r.mass) out.push(`  mass is ${say(r.mass, "kg")}`);
  }
  if (w && r.model && parts) {
    const first = endOf("left", r.model.left) === 0 ? "left" : "right";
    out.push("", `Parts, from the front, bottom and ${first} of it all`);
    for (const { part, box, cuts } of w.parts)
      for (const s of [{ shape: part, box }, ...cuts]) {
        const at = axes.map((x, i) => `${say(s.box[x][0], "mm")} ${[`from the ${first}`, "from the front", "up"][i]}`).join(", ");
        out.push(`  ${s.shape.name}${s.shape === part ? "" : `, cut from ${part.name}`}: ${s.shape.ball ? `${say(s.box.x[1].sub(s.box.x[0]), "mm")} across` : sayBox(s.box, "mm")}; ${at}`);
      }
  }
  if (r.mustHold.length) out.push("", "Must hold", ...r.mustHold.map(tried));
  if (r.expected.length) out.push("", "Expected", ...r.expected.map(tried));
  if (r.refused.length) out.push("", "To be refused", ...r.refused.map(tried));
  if (w && r.model) {
    const n = r.model.parts.length;
    out.push("", "What this rests on",
      `  ${w.relations} relations, worked out exactly, and each tried again on the answer.`,
      `  ${n > 1 ? `Every pair of the ${n} parts was looked at for overlap.` : "There is one part, so nothing can overlap."}`,
      ...(r.turned ? [`  Turned parts were looked at ${r.turned.looks} times, with numbers of about 15 digits.${r.turned.second ? ` ${r.turned.second}, which shares no code with this, looked at the same and agrees.` : ""}`] : []),
      ...(r.ranges ? [`  ${r.ranges.tried} versions were tried over the ranges given: ${r.ranges.how}.`] : []),
      `  Left and right are ${r.model.left === "its own" ? "its own" : "as you face it"}${r.model.leftSaid ? "." : ", as the model does not say."}`);
  }
  return out.join("\n");
}
