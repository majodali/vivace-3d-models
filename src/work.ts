// Works out where everything is and how big, and says what it could not.

import { type Drawn, type Model, type Part, sayToward, type Shape, shapesOf } from "./build.ts";
import { arcOf, back, heading, past, type P, type Piece } from "./drawn.ts";
import { Fraction } from "./fraction.ts";
import type { Problem } from "./outline.ts";
import type { Left, Toward } from "./read.ts";
import { type Axis, axisOf, type Direction, type Place, type Sentence, type Term, toward } from "./sentence.ts";
import { axes, type Box, type Edge, type Form, greater, lesser, pieces, round, type Solid, solidOf, type Step } from "./solids.ts";
import { Solver, Sum } from "./solve.ts";
import { say } from "./units.ts";

export { axes, type Box };
/** `box` is where its sides are. Of a part that is made from several shapes, it is the box round those that it starts with
 *  and that are added. `solid` is what it is when all is done. `shapes` are those that it is made from, whole. */
export interface Placed { part: Part; box: Box; solid: Solid; from: number[]; shapes: { shape: Shape; does: "start" | "add" | "keep" | "cut"; box: Box; form: Form; from: number[] }[] }
export interface Worked {
  parts: Placed[];
  /** Every size, with the lines that a size worked out came from. */
  sizes: { name: string; value: Fraction; unit: string; at: number; given: boolean; from: number[] }[];
  /** The box round it all. What is curved is taken as its box here, until an engine has made it. */
  overall: Box;
  relations: number;
  /** Arcs that slant, and how far they go past their ends is not a fraction. It is right to 12 digits. */
  near: string[];
}
export type Outcome =
  | { is: "worked out"; worked: Worked }
  | { is: "open" | "contradiction"; problems: Problem[] };

const end = (part: string, axis: Axis, which: 0 | 1): string => `${part}|${axis}|${which}`;
const size = (name: string): string => `size|${name}`;
/** Where a line of an outline starts, or the end of the last one if it is not where the first one starts. `r` is out from the axis. */
type Flat = Axis | "r";
const point = (shape: string, line: string, x: Flat): string => `${shape}|${line}|at ${x}`;
/** The two directions that an outline lies in, in the order that its points are held in. */
const planeOf = (s: Shape): [Flat, Axis] => (s.kind === "spun" ? ["r", s.along!] : axes.filter((x) => x !== s.along) as [Axis, Axis]);
/** The points of an outline, by the line that starts there. */
const pointsOf = ({ outline }: Shape): string[] => [...outline!.lines.map((l) => l.name), ...(outline!.starts === "axis" ? [""] : [])];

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
  if (p.line !== undefined) return Sum.unknown(point(p.of, p.line, x));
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
    if (p.kind !== "box" && p.kind !== "pushed") { // as big one way as another
      const [first, ...rest] = waysOf(p, "across");
      for (const x of rest) add(from(x).minus(from(first!)), p.at);
    }
  }
  const outlined = shapes.filter((p) => p.outline).map((p) => outlineOf(p));
  for (const o of outlined) o.say();
  for (const r of m.relations) for (const d of differences(r.sentence)) add(d, r.at);
  reach();

  /** An outline, as the solver has it: the two ends of each line are unknown, and each is where the next one starts. */
  function outlineOf(shape: Shape) {
    const { lines, starts } = shape.outline!;
    const plane = planeOf(shape);
    const points = pointsOf(shape);
    const spot = (i: number, k: number): Sum => Sum.unknown(point(shape.name, points[i % points.length]!, plane[k]!));
    const stepOf = (i: number, k: number): Sum => spot(i + 1, k).minus(spot(i, k));
    const way = (t: Toward): [0 | 1, 1 | -1] => (t === "out" || t === "in" ? [0, t === "out" ? 1 : -1] : [plane.indexOf(axisOf[t]) as 0 | 1, endOf(t, m.left) === 1 ? 1 : -1]);
    const settled = (sum: Sum): Fraction | undefined => { const v = solver.value(sum).sum; return v.of.size ? undefined : v.and; };
    const flat = (t: Toward): P => { const [k, sign] = way(t); return [k ? Fraction.zero : Fraction.of(sign), k ? Fraction.of(sign) : Fraction.zero]; };
    const done = new Set<string>();
    const near = new Set<string>();
    /** A line on its own, from 0, 0. Undefined while that is not settled. An arc that leads straight to its end has no arc here. */
    const made = new Map<number, Piece>();
    function piece(i: number): Piece | undefined {
      if (made.has(i)) return made.get(i);
      const to = [0, 1].map((k) => settled(stepOf(i, k)));
      const { name, arc } = lines[i]!;
      if (!to[0] || !to[1]) return undefined;
      const p: Piece = { name, from: [Fraction.zero, Fraction.zero], to: to as P };
      if (arc) {
        const off = "toward" in arc.off ? flat(arc.off.toward) : goes(arc.at === "start" ? i - 1 : i + 1, arc.at === "start" ? "end" : "start");
        if (!off) return undefined;
        const a = arc.at === "start" ? arcOf(p.from, p.to, off) : arcOf(p.to, p.from, back(off)); // seen from its end
        if (a) p.arc = { middle: a.middle, left: arc.at === "start" ? a.left : !a.left };
      }
      made.set(i, p);
      return p;
    }
    /** Which way a line goes at one end. Of a straight one in one direction, that is known before how far it goes is. */
    function goes(i: number, at: "start" | "end"): P | undefined {
      const k = (i + lines.length) % lines.length;
      const { arc, go } = lines[k]!;
      if (!arc && go.length < 2) return flat(go[0]!.toward);
      const p = piece(k);
      return p && heading(p, at);
    }
    /** Where the outline is furthest in a direction, if that is certain. */
    function furthest(k: 0 | 1, sign: 1 | -1): Sum | undefined {
      const all: { i: number; by: Fraction; name: string; exact: boolean }[] = [];
      for (const i of points.keys()) {
        all.push({ i, by: Fraction.zero, name: points[i]!, exact: true });
        if (!lines[i]?.arc) continue;
        const p = piece(i);
        if (!p) return undefined;
        const more = past(p, k, sign);
        if (more) all.push({ i, name: points[i]!, ...more });
      }
      const further = (a: (typeof all)[number], b: (typeof all)[number]): boolean => {
        const on = a.by.sub(b.by).mul(Fraction.of(sign));
        const known = settled(spot(a.i, k).minus(spot(b.i, k)));
        if (known) return known.mul(Fraction.of(sign)).add(on).sign() >= 0;
        // from b to a, along the lines or back along them: each step is known, or goes that way however far it goes
        const between = (from: number, to: number, along: 1 | -1): boolean => {
          let sum = on;
          for (let i = from; i % points.length !== to; i++) {
            const step = settled(stepOf(i, k));
            if (step) sum = sum.add(step.mul(Fraction.of(sign * along)));
            else if (!lines[i % points.length]!.go.some(({ toward }) => { const [x, s] = way(toward); return x === k && s === sign * along; })) return false;
          }
          return sum.sign() >= 0;
        };
        const round = starts !== "axis";
        return ((round || a.i >= b.i) && between(b.i, a.i, 1)) || ((round || b.i >= a.i) && between(a.i, b.i, -1));
      };
      const first = all.find((a) => all.every((b) => a === b || further(a, b)));
      if (first && !first.exact) near.add(`${shape.name}'s ${first.name}`);
      return first && spot(first.i, k).plus(Sum.number(first.by));
    }
    const sides = plane.flatMap((x, k) => ([1, -1] as const).filter((sign) => x !== "r" || sign > 0).map((sign) => ({ x, k: k as 0 | 1, sign })));
    return {
      shape, near: () => [...near], reached: () => done.size === sides.length,
      say(): void {
        if (starts === "axis") for (const i of [0, lines.length]) add(spot(i, 0), shape.at);
        else if (starts) add(spot(0, 0).minus(starts.is === "number" ? Sum.number(starts.amount.value) : Sum.unknown(size((starts as { name: string }).name))), shape.at);
        for (const [i, { go, at }] of lines.entries()) for (const k of [0, 1] as const) {
          const g = go.find(({ toward }) => way(toward)[0] === k);
          if (g && !g.by) continue;
          const by = !g ? new Sum() : g.by!.is === "number" ? Sum.number(g.by!.amount.value) : Sum.unknown(size((g.by as { name: string }).name));
          add(stepOf(i, k).minus(g ? by.times(Fraction.of(way(g.toward)[1])) : by), at);
        }
      },
      reach(): boolean {
        let more = false;
        for (const { x, k, sign } of sides) {
          const key = `${x}${sign}`;
          const at = done.has(key) ? undefined : furthest(k, sign);
          if (!at) continue;
          done.add(key);
          more = true;
          if (x !== "r") add(Sum.unknown(end(shape.name, x, sign > 0 ? 1 : 0)).minus(at), shape.at);
          else { const [y] = axes.filter((a) => a !== shape.along) as [Axis]; add(Sum.unknown(end(shape.name, y, 1)).minus(Sum.unknown(end(shape.name, y, 0))).minus(at.times(Fraction.of(2))), shape.at); }
        }
        return more;
      },
      steps: () => lines.flatMap(({ name, at, go }: Drawn, i) => go.filter((g) => !g.by).map((g) => ({ at, step: stepOf(i, way(g.toward)[0]), text: `Nothing settles how far ${sayToward(g.toward)} ${shape.name}'s ${name} goes.` }))),
      /** Where it all is, when it is settled. `least`: what is at 0 in each direction. */
      pieces(least: Fraction[]): Piece[] {
        return lines.map((_, i) => {
          const p = piece(i)!;
          const at = [0, 1].map((k) => { const v = settled(spot(i, k))!; const x = plane[k]!; return x === "r" ? v : v.sub(least[axes.indexOf(x)]!); }) as P;
          const moved = (q: P): P => [q[0].add(at[0]), q[1].add(at[1])];
          return { name: p.name, from: at, to: moved(p.to), ...(p.arc ? { arc: { ...p.arc, middle: moved(p.arc.middle) } } : {}) };
        });
      },
    };
  }

  /** The sides of an outline are where its lines go furthest. That is taken in as soon as it is certain which one does, and may settle others. */
  function reach(): void {
    while (outlined.map((o) => o.reach()).some((more) => more));
  }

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

  for (const o of outlined) {
    const unsure = o.shape.dimensions.length && !o.reached();
    for (const { text, at, step } of o.steps()) {
      if (!loose(step)) continue;
      open.push({ text: `${text}${unsure ? ` How big ${o.shape.name} is can settle that only once it is certain which of its lines goes furthest.` : ""}`, at: [at] });
      settle(step);
    }
  }
  reach();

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
    const big = (names: string[]) => (names.every((n) => ["ball", "spun"].includes(shapes.find((p) => p.name === n)!.kind)) ? "big" : words[x][0]);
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
      const box = boxOf(es);
      const outline = outlined.find((o) => o.shape === s.shape)?.pieces(least);
      const { kind, along } = s.shape;
      return [{
        shape: s.shape, does: s.do, box, form: { kind, box, ...(along ? { along } : {}), ...(outline ? { outline } : {}) },
        from: [...new Set([s.shape.at, ...(s.shape.outline?.lines ?? []).map((l) => l.at), ...es.flat().flatMap((e) => e?.from ?? [])])].sort((a, b) => a - b),
      }];
    });
    const of = (name: string) => shapes.find((s) => s.shape.name === name)!;
    const solid = solidOf(part.steps.map((s): Step => {
      if (s.do !== "round") return { do: s.do, form: of(s.shape.name).form };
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
      parts, overall, relations: m.relations.length, near: outlined.flatMap((o) => o.near()),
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
  for (const { shape, box, form } of w.parts.flatMap((p) => p.shapes)) {
    for (const x of axes) for (const k of [0, 1] as const) known.set(end(shape.name, x, k), box[x][k]);
    if (form.outline) pointsOf(shape).forEach((line, i) => planeOf(shape).forEach((x, k) => known.set(point(shape.name, line, x), (form.outline![i]?.from ?? form.outline!.at(-1)!.to)[k]!)));
  }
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
