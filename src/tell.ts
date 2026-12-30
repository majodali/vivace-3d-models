// A report as text.

import { type Checked, type Report, sayBox, sayChanges, sayOverall } from "./check.ts";
import { own } from "./engines/own.ts";
import { type Angles, roundTurned, settled } from "./motion.ts";
import type { Problem } from "./outline.ts";
import type { Left } from "./read.ts";
import { notLookedAt } from "./unasked.ts";
import { say, small } from "./units.ts";
import { axes, type Box, endOf } from "./work.ts";

export const lines = (at: number[]): string => {
  const ls = [...new Set(at)].filter((l) => l > 0);
  return ls.length ? ` [line${ls.length > 1 ? "s" : ""} ${ls.join(", ")}]` : "";
};
export const problem = (p: Problem): string => `  - ${p.text}${lines(p.at)}`;
const tried = (c: Checked): string => `  ${c.holds ? "yes" : "NO "}  ${c.text}${c.holds ? `   (${c.found})` : `: ${c.found}${lines([c.at])}`}`;

/** How big a box is, and where. The front, bottom and left of it all, with every hinge at 0°, are at 0. */
function where(b: Box, left: Left): string {
  const first = endOf("left", left) === 0 ? "left" : "right";
  return `${sayBox(b, "mm")}; ${axes.map((x, i) => `${say(b[x][0], "mm")} ${[`from the ${first}`, "from the front", "up"][i]}`).join(", ")}`;
}

/** Is everything as the file says it is? */
export const asSaid = (r: Report): boolean => r.verdict === "sound" && [...r.expected, ...r.refused].every((c) => c.holds);

/** With `parts`, also how big each part is and where. With `angles`, that is with the hinges turned so far. */
export function tell(r: Report, source: string, parts = false, angles?: Angles): string {
  const w = r.worked;
  const at = angles && Object.entries(angles).map(([called, a]) => `${called} ${say(a, "°")}`).join(" and ");
  const turns = angles && r.motion?.turns(angles);
  const places = turns && w ? w.parts.map((p) => ({ name: p.part.name, solid: p.solid, turn: turns(p.part.name) })) : [];
  const into = places.flatMap((a, i) => places.slice(i + 1).flatMap((b) => {
    const deep = own.into(a, b);
    return deep ? [`${a.name} and ${b.name} overlap, by about ${+deep.toFixed(3)} mm.`] : [];
  }));
  const but = into.length ? `, but at ${at} parts overlap` : r.verdict === "sound" && !asSaid(r) ? ", but not as the file says" : r.verdict === "sound" && r.unasked?.looks.length ? `, but ${notLookedAt(r.unasked)}` : "";
  const out = [`${r.name}${r.changes.length ? `, ${sayChanges(r.changes)}` : ""}: ${r.verdict}${but}`];
  if (r.problems.length) out.push("", "Problems", ...r.problems.map(problem));
  if (r.verdict === "contradiction") {
    const text = source.split("\n");
    out.push("", ...r.problems[0]!.at.map((l) => `  ${String(l).padStart(4)}  ${text[l - 1]!.trim()}`));
  }
  if (w && r.model) {
    out.push("", "Worked out");
    for (const s of w.sizes) if (!s.given) out.push(`  ${s.name} is ${say(s.value, s.unit)}${lines(s.from)}`);
    out.push(`  overall: ${sayOverall(w, "mm")}`);
    if (r.mass) out.push(`  mass is ${say(r.mass, "kg")}`);
  }
  if (w && r.model && parts && places.length) {
    out.push("", `At ${at}`, ...into.map((t) => `  NO   ${t}`), `  overall: ${sayBox(roundTurned(places), "mm")}`);
    for (const p of places) out.push(`  ${p.name}: ${where(roundTurned([p]), r.model.left)}${p.turn && !settled(p.solid, p.turn) ? "   (the box round it, as it is turned)" : ""}`);
  } else if (w && r.model && parts) {
    const first = endOf("left", r.model.left) === 0 ? "left" : "right";
    out.push("", `Parts, from the front, bottom and ${first} of it all`);
    for (const { part, box, cuts } of w.parts)
      for (const s of [{ shape: part, box }, ...cuts]) {
        const [long, at] = where(s.box, r.model.left).split("; ");
        out.push(`  ${s.shape.name}${s.shape === part ? "" : `, cut from ${part.name}`}: ${s.shape.ball ? `${say(s.box.x[1].sub(s.box.x[0]), "mm")} across` : long}; ${at}`);
      }
  }
  if (r.mustHold.length) out.push("", "Must hold", ...r.mustHold.map(tried));
  if (r.expected.length) out.push("", "Expected", ...r.expected.map(tried));
  if (r.refused.length) out.push("", "To be refused", ...r.refused.map(tried));
  if (r.unasked?.looks.length) out.push("", "Not looked at, as nothing asks for it", ...r.unasked.looks.map((l) => `  ${l.what}   (ask: ${l.ask})`));
  if (r.unasked?.limits.length) out.push("", `${r.unasked.looks.length ? "Nor this, as it" : "Not looked at, as it"} needs a number from you`, ...r.unasked.limits.map((l) => `  ${l.what}   (${l.ask})`));
  if (w && r.model) {
    const n = r.model.parts.length;
    out.push("", "What this rests on",
      `  ${w.relations} relations, worked out exactly, and each tried again on the answer.`,
      `  ${n > 1 ? `Every pair of the ${n} parts was looked at for overlap${r.motion?.hinges.length ? ", with every hinge at 0°" : ""}.` : "There is one part, so nothing can overlap."}`,
      ...(r.turned ? [`  Turned parts were looked at ${r.turned.looks} times, with numbers of about 15 digits.${r.turned.second ? ` ${r.turned.second}, which shares no code with this, looked at the same and agrees.` : ""}`] : []),
      ...(r.searched ? [`  "Every" is every angle there is, and of several hinges every combination. It took ${r.searched.looks} looks.${r.searched.fine ? ` Only an overlap of less than ${small(r.searched.fine)} can have been missed.` : ""}${r.searched.close ? ` A least or a most may be out by ${small(r.searched.close)}, unless more is said.` : ""}`] : []),
      ...(r.ranges ? [`  ${r.ranges.tried} versions were tried over the ranges given: ${r.ranges.how}.`] : []),
      `  Left and right are ${r.model.left === "its own" ? "its own" : "as you face it"}${r.model.leftSaid ? "." : ", as the model does not say."}`);
  }
  return out.join("\n");
}
