// Works out where everything is and how big, and says what it could not.

import { type Model, type Part, type Shape, shapesOf } from "./build.ts";
import { Fraction } from "./fraction.ts";
import type { Problem } from "./outline.ts";
import type { Left } from "./read.ts";
import { type Axis, axisOf, type Direction, type Place, type Sentence, type Term, toward } from "./sentence.ts";
import { axes, type Box, type Edge, greater, lesser, pieces, round, type Solid, solidOf, type Step } from "./solids.ts";
import { Solver, Sum } from "./solve.ts";
import { say } from "./units.ts";

export { axes, type Box };
/** `box` is where its sides are. Of a part that is made from several shapes, it is the box round those that it starts with
 *  and that are added. `solid` is what it is when all is done. `shapes` are those that it is made from, whole. */
export interface Placed { part: Part; box: Box; solid: Solid; from: number[]; shapes: { shape: Shape; does: "start" | "add" | "keep" | "cut"; box: Box; from: number[] }[] }
export interface Worked {
  parts: Placed[];
  /** Every size, with the lines that a size worked out came from. */
  sizes: { name: string; value: Fraction; unit: string; at: number; given: boolean; from: number[] }[];
  /** The box round it all. What is curved is taken as its box here, until an engine has made it. */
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
const placeOf = (p: Place, left: Left): Sum => {
  const x = axisOf[p.side];
  if (p.as !== "axis") return Sum.unknown(end(p.of, x, endOf(p.side, left)));
  return Sum.unknown(end(p.of, x, 0)).plus(Sum.unknown(end(p.of, x, 1))).times(Fraction.half);
};

const facing: Record<Place["side"], Place["side"]> = { left: "right", right: "left", front: "back", back: "front", bottom: "top", top: "bottom" };
/** Twice how far apart two middles are. */
const middles = (a: string, b: string, x: Axis): Sum => ([0, 1] as const).reduce((t, k) => t.plus(Sum.unknown(end(a, x, k))).minus(Sum.unknown(end(b, x, k))), new Sum());

export function sums(left: Left) {
  const at = (p: Place): Sum => placeOf(p, left);
  const long = (t: Term): Sum => (t.is === "number" ? Sum.number(t.amount.value) : Sum.unknown(size((t as { name: string }).name)));
  const signed = (s: Sum, positive: boolean): Sum => (positive ? s : s.times(Fraction.one.neg()));
  /** What has to be nothing for a relation to be so. The sentences that settle nothing have none. */
  return function differences(s: Sentence): Sum[] {
    switch (s.form) {
      case "level": return s.pairs.map(([a, b]) => at(a).minus(at(b)));
      case "touches": return [at(s.a).minus(at(s.b))];
      case "touches middle": return [
        at({ of: s.a, side: facing[s.b.side] }).minus(at(s.b)),
        ...axes.filter((x) => x !== axisOf[s.b.side]).map((x) => middles(s.a, s.b.of, x)),
      ];
      case "apart": return [along(s.a, s.direction, s.b, left).minus(long(s.by))];
      case "inset": return s.pairs.map(([a, b]) => at(a).minus(at(b)).plus(signed(long(s.by), (endOf(b.side, left) === 1) === (s.which === "inside"))));
      case "centred": return s.axes.map((x) => middles(s.a, s.b, x));
      case "compare": return [long(s.a).minus(long(s.b))];
      default: return [];
    }
  };
}

/** The directions that a dimension of a shape is told of. */
const waysOf = (p: Shape, which: string): Axis[] =>
  which === "across" ? axes.filter((x) => x !== p.along) : which === "long" ? [p.along!] : [which === "deep" ? "y" : which === "high" ? "z" : "x"];

/** `off`: with one shape made so much larger that way than its line says, as an allowance lets it be. */
export function workOut(m: Model, off?: { shape: string; which: string; by: Fraction }): Outcome {
  const solver = new Solver();
  const lines: number[] = []; // of each equation
  const add = (sum: Sum, at: number) => solver.add(sum, lines.push(at) - 1);
  const differences = sums(m.left);
  const linesOf = (equations: number[]) => [...new Set(equations.map((e) => lines[e]!))].filter((l) => l > 0).sort((a, b) => a - b);

  for (const s of m.sizes) if (s.given?.kind === "length") add(Sum.unknown(size(s.name)).minus(Sum.number(s.given.value)), s.at);
  const shapes: Shape[] = m.parts.flatMap(shapesOf);
  for (const p of shapes) {
    const from = (x: Axis) => Sum.unknown(end(p.name, x, 1)).minus(Sum.unknown(end(p.name, x, 0)));
    for (const { by, which } of p.dimensions) {
      const more = off?.shape === p.name && off.which === which ? off.by : Fraction.zero;
      add(from(waysOf(p, which)[0]!).minus(by.is === "number" ? Sum.number(by.amount.value) : Sum.unknown(size((by as { name: string }).name))).minus(Sum.number(more)), p.at);
    }
    if (p.kind !== "box") { // as big one way as another
      const [first, ...rest] = waysOf(p, "across");
      for (const x of rest) add(from(x).minus(from(first!)), p.at);
    }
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
    const [from, to] = [0, 1].map((k) => (p: Shape) => Sum.unknown(end(p.name, x, k as 0 | 1))) as [(p: Shape) => Sum, (p: Shape) => Sum];
    const long = (p: Shape) => to(p).minus(from(p));
    const groups: Shape[][] = [];
    const ended = shapes.filter((p) => !p.endless || p.along !== x); // the others have no ends to settle
    for (const p of ended.filter((p) => !loose(long(p)))) {
      const g = groups.find((g) => !loose(from(p).minus(from(g[0]!))));
      if (g) g.push(p);
      else groups.push([p]);
    }
    groups.sort((a, b) => b.length - a.length);
    settle(from(groups[0]?.[0] ?? ended[0]!));
    const slide: [number, string][] = [];
    for (const g of groups.slice(1)) {
      if (!loose(from(g[0]!))) continue;
      slide.push([g[0]!.at, listed(g.map((p) => p.name))]);
      settle(from(g[0]!));
    }
    for (const [at, names] of grouped(slide)) open.push({ text: `${capital(listed(names))} can still slide ${words[x][1]}.`, at: [at] });
    const big = (names: string[]) => (names.every((n) => shapes.find((p) => p.name === n)!.kind === "ball") ? "big" : words[x][0]);
    const unsized: [number, string][] = [];
    const nowhere: [number, string][] = [];
    for (const p of ended) {
      if (!loose(from(p)) && !loose(to(p))) continue;
      (loose(from(p)) && loose(to(p)) ? nowhere : unsized).push([p.at, p.name]);
      if (loose(from(p))) settle(from(p));
      if (loose(to(p))) settle(to(p));
    }
    const are = (names: string[]) => (names.length > 1 ? "are" : "is");
    for (const [at, names] of grouped(unsized)) open.push({ text: `Nothing settles how ${big(names)} ${listed(names)} ${are(names)}.`, at: [at] });
    for (const [at, names] of grouped(nowhere)) open.push({ text: `Nothing settles how ${big(names)} ${listed(names)} ${are(names)}, nor where ${names.length > 1 ? "they are" : "it is"}, ${words[x][1]}.`, at: [at] });
  }
  if (open.length) return { is: "open", problems: open };

  const known = (name: string) => {
    const { sum, equations } = solver.value(Sum.unknown(name));
    return { value: sum.and, from: linesOf(equations) };
  };
  type Ends = ({ value: Fraction; from: number[] } | undefined)[][];
  const ends = (p: Shape): Ends => axes.map((x) => [0, 1].map((k) => (p.endless && p.along === x ? undefined : known(end(p.name, x, k as 0 | 1)))));
  const body = (p: Part) => p.steps.flatMap((s) => (s.do === "start" || s.do === "add" ? [s.shape] : []));
  const raw = m.parts.map((part) => ({ part, body: body(part).map(ends) }));
  // The front left bottom corner of the whole is taken as 0, 0, 0
  const least = axes.map((_, i) => raw.flatMap((p) => p.body.map((e) => lesser(e[i]![0]!.value, e[i]![1]!.value))).reduce(lesser));
  const parts = raw.map(({ part, body }): Placed => {
    const box = round(body.map((e) => boxOf(e)));
    // what has no ends goes well beyond the part, on both sides
    function boxOf(ends: Ends): Box {
      return Object.fromEntries(axes.map((x, i) => {
        const [a, b] = ends[i]!;
        if (a && b) return [x, [a.value.sub(least[i]!), b.value.sub(least[i]!)]];
        const [from, to] = box[x];
        const more = greater(to.sub(from), Fraction.one);
        return [x, [from.sub(more), to.add(more)]];
      })) as unknown as Box;
    }
    const shapes = part.steps.flatMap((s) => {
      if (s.do === "round") return [];
      const es = ends(s.shape);
      return [{ shape: s.shape, does: s.do, box: boxOf(es), from: [...new Set([s.shape.at, ...es.flat().flatMap((e) => e?.from ?? [])])].sort((a, b) => a - b) }];
    });
    const of = (name: string) => shapes.find((s) => s.shape.name === name)!;
    const solid = solidOf(part.steps.map((s): Step => {
      if (s.do !== "round") return { do: s.do, form: { kind: s.shape.kind, box: of(s.shape.name).box, ...(s.shape.along ? { along: s.shape.along } : {}) } };
      const at = (p: Place, box: Box): [Fraction, Fraction] => { const v = box[axisOf[p.side]][endOf(p.side, m.left)]; return [v, v]; };
      const edges = s.edges.map((e): Edge => {
        const [a, b] = [of(e.a.of).box, of(e.b.of).box];
        const along = axes.find((x) => x !== axisOf[e.a.side] && x !== axisOf[e.b.side])!;
        const both: [Fraction, Fraction] = [greater(a[along][0], b[along][0]), lesser(a[along][1], b[along][1])];
        return { along, box: { [axisOf[e.a.side]]: at(e.a, a), [axisOf[e.b.side]]: at(e.b, b), [along]: both } as unknown as Box, ...(e.round ? { round: e.round.map((x) => axisOf[x]) } : {}) };
      });
      return { do: "round", edges, by: s.by.is === "number" ? s.by.amount.value : known(size((s.by as { name: string }).name)).value };
    }));
    return { part, box, solid, shapes, from: [...new Set([part.at, ...(part.plain ? shapes[0]!.from : shapes.flatMap((s) => s.from))])].sort((a, b) => a - b) };
  });
  const there = parts.flatMap((p) => (p.solid.curved ? [p.box] : pieces(p.solid)));
  const overall = round(there.length ? there : parts.map((p) => p.box));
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
  for (const { shape: { name }, box } of w.parts.flatMap((p) => p.shapes))
    for (const x of axes) for (const k of [0, 1] as const) known.set(end(name, x, k), box[x][k]);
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
