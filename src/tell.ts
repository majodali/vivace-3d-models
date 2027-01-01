// A report as text.

import { type Checked, measuresOf, type Report, sayBox, sayChanges, sayOverall, sayShape } from "./check.ts";
import { own } from "./engines/own.ts";
import { Fraction } from "./fraction.ts";
import { type Angles, roundTurned, settled } from "./motion.ts";
import { type Drawn, sayToward, type Shape, shapesOf } from "./build.ts";
import { type Piece, radius } from "./drawn.ts";
import type { Problem } from "./outline.ts";
import type { Left } from "./read.ts";
import { axisOf, listed } from "./sentence.ts";
import { notLookedAt } from "./unasked.ts";
import { say, small } from "./units.ts";
import { axes, type Box, endOf, type Placed } from "./work.ts";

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

/** A shape that a part is made from. Of a cylinder, where its axis is, and its first end if it has one. */
export function whereShape({ shape: s, box: b }: Placed["shapes"][number], left: Left): string {
  if (s.kind === "box") return where(b, left);
  if (s.kind === "pushed") return `${sayShape(s, b)}; ${where(b, left).split("; ")[1]}`;
  if (s.kind === "ball") return `${say(measuresOf(s, b)[0]![0], "mm")} across; ${where(b, left).split("; ")[1]}`;
  const from = [`from the ${endOf("left", left) === 0 ? "left" : "right"}`, "from the front", "up"];
  const at = axes.flatMap((x, i) => (x === s.along ? [] : [`${say(b[x][0].add(b[x][1]).mul(Fraction.half), "mm")} ${from[i]}`]));
  const end = axes.indexOf(s.along!);
  return `${sayShape(s, b)}; its axis ${at.join(", ")}${s.endless ? "" : `, and it starts ${say(b[s.along!][0], "mm")} ${from[end]}`}`;
}
/** Each line of an outline, with how far it goes, and how round an arc is. */
export function drawnLines({ shape, form }: Placed["shapes"][number]): string[] {
  const far = (s: Shape, p: Piece, go: Drawn["go"]): string =>
    go.map(({ toward }) => {
      // the first of its two directions is out from the axis, or the first of x, y and z that it lies in
      const k = s.kind === "spun" ? (toward === "out" || toward === "in" ? 0 : 1) : axisOf[toward as "top"] === axes.find((x) => x !== s.along) ? 0 : 1;
      return `${say(p.to[k]!.sub(p.from[k]!).abs(), "mm")} ${sayToward(toward)}`;
    }).join(" and ");
  return (shape.outline?.lines ?? []).map((l, i) => {
    const p = form.outline![i]!;
    const r = radius(p);
    return `${l.name}: ${l.arc ? "an arc" : "straight"}, ${far(shape, p, l.go)}${r ? `, with a radius of ${say(r.value, "mm")}` : ""}`;
  });
}
const does = { start: "the start of", add: "added to", keep: "which it is kept within, for", cut: "cut from" } as const;

/** Is everything as the file says it is? */
export const asSaid = (r: Report): boolean => r.verdict === "sound" && [...r.expected, ...r.refused].every((c) => c.holds);

export const percent = (part: number): string => `${+(part * 100).toPrecision(1)} %`;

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
    for (const p of r.inPieces ?? []) out.push(`  ${p.part} is in ${p.pieces} separate pieces`);
    for (const x of r.rounded ?? []) out.push(`  ${x.text}${lines([x.at])}`);
    if (r.mass) out.push(`  mass is ${say(r.mass, "kg")}`);
  }
  if (w && r.model && parts && places.length) {
    out.push("", `At ${at}`, ...into.map((t) => `  NO   ${t}`), `  overall: ${sayBox(roundTurned(places), "mm")}`);
    for (const p of places) out.push(`  ${p.name}: ${where(roundTurned([p]), r.model.left)}${p.turn && !settled(p.solid, p.turn) ? "   (the box round it, as it is turned)" : ""}`);
  } else if (w && r.model && parts) {
    const first = endOf("left", r.model.left) === 0 ? "left" : "right";
    out.push("", `Parts, from the front, bottom and ${first} of it all`);
    for (const { part, box, shapes } of w.parts) {
      if (!part.plain) out.push(`  ${part.name}, made from ${listed(shapes.map((s) => s.shape.name))}`);
      for (const s of shapes) out.push(...[`  ${s.shape.name}${part.plain && s === shapes[0] ? "" : `, ${does[s.does]} ${part.name}`}: ${part.plain && s === shapes[0] && s.shape.kind === "box" ? where(box, r.model.left) : whereShape(s, r.model.left)}`, ...drawnLines(s).map((l) => `    ${l}`)]);
    }
  }
  if (r.mustHold.length) out.push("", "Must hold", ...r.mustHold.map(tried));
  if (r.expected.length) out.push("", "Expected", ...r.expected.map(tried));
  if (r.refused.length) out.push("", "To be refused", ...r.refused.map(tried));
  if (r.unasked?.looks.length) out.push("", "Not looked at, as nothing asks for it", ...r.unasked.looks.map((l) => `  ${l.what}   (ask: ${l.ask})`));
  if (r.unasked?.limits.length) out.push("", `${r.unasked.looks.length ? "Nor this, as it" : "Not looked at, as it"} needs a number from you`, ...r.unasked.limits.map((l) => `  ${l.what}   (${l.ask})`));
  if (w && r.model) {
    const n = r.model.parts.length;
    const loose = r.model.parts.flatMap(shapesOf).filter((s) => s.allowance).length;
    out.push("", "What this rests on",
      `  ${w.relations} relation${w.relations === 1 ? "" : "s"}, worked out exactly, and each tried again on the answer.`,
      ...(w.near.length ? [`  How far ${listed(w.near)} bulge${w.near.length > 1 ? "" : "s"} cannot be written as a fraction, so that and what hangs on it is right to 12 digits.`] : []),
      `  ${n > 1 ? `Every pair of the ${n} parts was looked at for overlap${r.motion?.hinges.length ? ", with every hinge at 0°" : ""}.` : "There is one part, so nothing can overlap."}`,
      ...(r.made ? [`  ${listed(r.made.parts)} ${r.made.parts.length > 1 ? "were" : "was"} made by ${r.made.by}. A volume or a surface, and the mass from it, is right to about one part in a million.${r.made.second ? ` ${r.made.second.name}, which shares no code with it, made the same out of flat faces and agrees, as closely as those allow: to ${percent(r.made.second.within)}.` : ""}`] : []),
      ...(loose ? [`  ${loose} shape${loose > 1 ? "s have" : " has"} an allowance. ${r.model.mustHold.some((c) => c.allowance) ? `What is asked "at every allowance" was looked at with each of them at both ends, in the combination that is worst.` : ""} All else is at the sizes as written.`.replace("  All", " All")] : []),
      ...(r.turned ? [`  Turned parts were looked at ${r.turned.looks} times, with numbers of about 15 digits.${r.turned.second ? ` ${r.turned.second}, which shares no code with this, looked at the same and agrees.` : ""}`] : []),
      ...(r.searched ? [`  "Every" is every angle there is, and of several hinges every combination. It took ${r.searched.looks} looks.${r.searched.fine ? ` Only an overlap of less than ${small(r.searched.fine)} can have been missed.` : ""}${r.searched.close ? ` A least or a most may be out by ${small(r.searched.close)}, unless more is said.` : ""}`] : []),
      ...(r.ranges ? [`  ${r.ranges.tried} versions were tried over the ranges given: ${r.ranges.how}.`] : []),
      `  Left and right are ${r.model.left === "its own" ? "its own" : "as you face it"}${r.model.leftSaid ? "." : ", as the model does not say."}`);
  }
  return out.join("\n");
}
