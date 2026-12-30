// Works out where everything is and how big, and says what it could not.

import type { Model, Part } from "./build.ts";
import { Fraction } from "./fraction.ts";
import type { Problem } from "./outline.ts";
import type { Left } from "./read.ts";
import { type Axis, axisOf, type Direction, type Place, type Sentence, type Term, toward } from "./sentence.ts";
import { axes, type Box, lesser, pieces, round, type Solid } from "./solids.ts";
import { Solver, Sum } from "./solve.ts";
import { say } from "./units.ts";

export { axes, type Box };
/** `box` is where its sides are. `solid` is what it is, less what is cut from it. */
export interface Placed { part: Part; box: Box; solid: Solid; from: number[] }
export interface Worked {
  parts: Placed[];
  /** Every size, with the lines that a size worked out came from. */
  sizes: { name: string; value: Fraction; unit: string; at: number; given: boolean; from: number[] }[];
  overall: Box;
  relations: number;
}
export type Outcome =
  | { is: "worked out"; worked: Worked }
  | { is: "open" | "contradiction"; problems: Problem[] };

const end = (part: string, axis: Axis, which: 0 | 1): string => `${part}|${axis}|${which}`;
const size = (name: string): string => `size|${name}`;

/** Which end of its axis a side is at. Only left and right depend on the viewpoint (docs/model.md, 4.1). */
export const endOf = (side: Place["side"], left: Left): 0 | 1 =>
  side === "left" || side === "right" ? ((side === "right") === (left === "as you face it") ? 1 : 0) : side === "back" || side === "top" ? 1 : 0;

/** How far one place is from another in a direction: less than nothing if it is the other way. */
export function along(a: Place, d: Direction, b: Place, left: Left): Sum {
  const by = placeOf(a, left).minus(placeOf(b, left));
  return endOf(toward(d), left) === 1 ? by : by.times(Fraction.one.neg());
}
const placeOf = (p: Place, left: Left): Sum => Sum.unknown(end(p.of, axisOf[p.side], endOf(p.side, left)));

export function sums(left: Left) {
  const at = (p: Place): Sum => placeOf(p, left);
  const long = (t: Term): Sum => (t.is === "number" ? Sum.number(t.amount.value) : Sum.unknown(size((t as { name: string }).name)));
  const signed = (s: Sum, positive: boolean): Sum => (positive ? s : s.times(Fraction.one.neg()));
  /** What has to be nothing for a relation to be so. The sentences that settle nothing have none. */
  return function differences(s: Sentence): Sum[] {
    switch (s.form) {
      case "level": return s.pairs.map(([a, b]) => at(a).minus(at(b)));
      case "touches": return [at(s.a).minus(at(s.b))];
      case "apart": return [along(s.a, s.direction, s.b, left).minus(long(s.by))];
      case "inset": return s.pairs.map(([a, b]) => at(a).minus(at(b)).plus(signed(long(s.by), (endOf(b.side, left) === 1) === (s.which === "inside"))));
      case "centred": return s.axes.map((x) => ([0, 1] as const).reduce((t, k) => t.plus(Sum.unknown(end(s.a, x, k))).minus(Sum.unknown(end(s.b, x, k))), new Sum()));
      case "compare": return [long(s.a).minus(long(s.b))];
      default: return [];
    }
  };
}

export function workOut(m: Model): Outcome {
  const solver = new Solver();
  const lines: number[] = []; // of each equation
  const add = (sum: Sum, at: number) => solver.add(sum, lines.push(at) - 1);
  const differences = sums(m.left);
  const linesOf = (equations: number[]) => [...new Set(equations.map((e) => lines[e]!))].filter((l) => l > 0).sort((a, b) => a - b);

  for (const s of m.sizes) if (s.given?.kind === "length") add(Sum.unknown(size(s.name)).minus(Sum.number(s.given.value)), s.at);
  for (const p of m.parts)
    for (const { by, which } of p.dimensions) {
      const x: Axis = which === "wide" ? "x" : which === "deep" ? "y" : "z";
      const long = by.is === "number" ? Sum.number(by.amount.value) : Sum.unknown(size((by as { name: string }).name));
      add(Sum.unknown(end(p.name, x, 1)).minus(Sum.unknown(end(p.name, x, 0))).minus(long), p.at);
    }
  for (const r of m.relations) for (const d of differences(r.sentence)) add(d, r.at);

  if (solver.conflicts.length) {
    const c = solver.conflicts[0]!;
    return {
      is: "contradiction",
      problems: [{ text: `These cannot all be so: together they are out by ${say(c.by, "mm")}. Change or take out one of them.`, at: linesOf(c.equations) }],
    };
  }

  // What is open is told once for each relation that is missing. When one is told, it is
  // taken as settled, so that what only follows from it is not told as well.
  const open: Problem[] = [];
  const loose = (sum: Sum): boolean => solver.value(sum).sum.of.size > 0;
  const settle = (sum: Sum) => add(sum.minus(Sum.number(solver.value(sum).sum.and)), 0);
  for (const s of m.sizes) {
    const of = Sum.unknown(size(s.name));
    if (s.given || !loose(of)) continue;
    open.push({ text: `Nothing settles ${s.name}.`, at: [s.at] });
    settle(of);
  }

  // Where the whole model is, is not asked. So in each direction one part is held still:
  // the first of the largest group of parts that are settled against each other.
  const words = { x: ["wide", "left or right"], y: ["deep", "to the front or back"], z: ["high", "up or down"] } as const;
  for (const x of axes) {
    const [from, to] = [0, 1].map((k) => (p: Part) => Sum.unknown(end(p.name, x, k as 0 | 1))) as [(p: Part) => Sum, (p: Part) => Sum];
    const long = (p: Part) => to(p).minus(from(p));
    const groups: Part[][] = [];
    for (const p of m.parts.filter((p) => !loose(long(p)))) {
      const g = groups.find((g) => !loose(from(p).minus(from(g[0]!))));
      if (g) g.push(p);
      else groups.push([p]);
    }
    groups.sort((a, b) => b.length - a.length);
    settle(from(groups[0]?.[0] ?? m.parts[0]!));
    const slide: [number, string][] = [];
    for (const g of groups.slice(1)) {
      if (!loose(from(g[0]!))) continue;
      slide.push([g[0]!.at, listed(g.map((p) => p.name))]);
      settle(from(g[0]!));
    }
    for (const [at, names] of grouped(slide)) open.push({ text: `${capital(listed(names))} can still slide ${words[x][1]}.`, at: [at] });
    const unsized: [number, string][] = [];
    const nowhere: [number, string][] = [];
    for (const p of m.parts) {
      if (!loose(from(p)) && !loose(to(p))) continue;
      (loose(from(p)) && loose(to(p)) ? nowhere : unsized).push([p.at, p.name]);
      if (loose(from(p))) settle(from(p));
      if (loose(to(p))) settle(to(p));
    }
    const are = (names: string[]) => (names.length > 1 ? "are" : "is");
    for (const [at, names] of grouped(unsized)) open.push({ text: `Nothing settles how ${words[x][0]} ${listed(names)} ${are(names)}.`, at: [at] });
    for (const [at, names] of grouped(nowhere)) open.push({ text: `Nothing settles how ${words[x][0]} ${listed(names)} ${are(names)}, nor where ${names.length > 1 ? "they are" : "it is"}, ${words[x][1]}.`, at: [at] });
  }
  if (open.length) return { is: "open", problems: open };

  const known = (name: string) => {
    const { sum, equations } = solver.value(Sum.unknown(name));
    return { value: sum.and, from: linesOf(equations) };
  };
  const raw = m.parts.map((part) => ({ part, ends: axes.map((x) => [known(end(part.name, x, 0)), known(end(part.name, x, 1))] as const) }));
  // The front left bottom corner of the whole is taken as 0, 0, 0
  const least = axes.map((_, i) => raw.map((p) => (p.ends[i]![0].value.compare(p.ends[i]![1].value) < 0 ? p.ends[i]![0].value : p.ends[i]![1].value)).reduce(lesser));
  const parts = raw.map(({ part, ends }): Placed => {
    const box = Object.fromEntries(axes.map((x, i) => [x, ends[i]!.map((e) => e.value.sub(least[i]!))])) as unknown as Box;
    return { part, box, solid: { box, ball: false, cuts: [] }, from: [...new Set([part.at, ...ends.flat().flatMap((e) => e.from)])].sort((a, b) => a - b) };
  });
  const overall = round(parts.flatMap((p) => pieces(p.solid)));
  return {
    is: "worked out",
    worked: {
      parts, overall, relations: m.relations.length,
      sizes: m.sizes.map((s) => {
        const length = !s.given || s.given.kind === "length";
        const k = length ? known(size(s.name)) : { value: s.given!.value, from: [] };
        return { name: s.name, value: k.value, unit: s.given?.unit ?? "mm", at: s.at, given: !!s.given, from: s.given ? [s.at] : k.from };
      }),
    },
  };
}

/** The values, to put into a sentence afterwards: the answer is tested against every relation, not trusted. */
export function valueOf(w: Worked): (s: Sum) => Fraction {
  const known = new Map<string, Fraction>(w.sizes.map((s) => [size(s.name), s.value]));
  for (const p of w.parts) for (const x of axes) for (const k of [0, 1] as const) known.set(end(p.part.name, x, k), p.box[x][k]);
  return (s) => [...s.of].reduce((t, [name, k]) => t.add(known.get(name)!.mul(k)), s.and);
}

export const listed = (xs: string[]): string => (xs.length < 2 ? xs.join("") : xs.length > 6 ? `${xs.slice(0, 2).join(", ")} and ${xs.length - 2} more` : `${xs.slice(0, -1).join(", ")} and ${xs.at(-1)}`);
const capital = (s: string): string => s[0]!.toUpperCase() + s.slice(1);
/** Parts made by one line are spoken of together. */
function grouped(xs: [number, string][]): Map<number, string[]> {
  const by = new Map<number, string[]>();
  for (const [at, name] of xs) by.set(at, [...(by.get(at) ?? []), name]);
  return by;
}
