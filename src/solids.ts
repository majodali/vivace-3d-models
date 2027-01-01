// Exact geometry, with no engine and no rounding: boxes that face the space's directions,
// what is made of them by adding, cutting and keeping within, and whole balls. What touches
// what, what overlaps, and how far apart things are. Anything turned or curved is for an engine.

import type { Piece } from "./drawn.ts";
import { Fraction } from "./fraction.ts";
import type { Axis, Kind } from "./sentence.ts";

export const axes: Axis[] = ["x", "y", "z"];
/** From and to, along x, y and z. */
export type Box = Record<Axis, [Fraction, Fraction]>;
/** A whole shape, with nothing done to it. A ball is held as the box round it. So is a cylinder, with which way its axis runs. What is made from an
 *  outline has that as well. If it is pushed, its points are where they are in the other two directions, in the order of x, y and z. If it is spun, they are
 *  how far from the axis, and where along it. If that starts and ends on the axis, the axis closes it. */
export interface Form { kind: Kind; box: Box; along?: Axis; outline?: Piece[] }
/** A straight edge along a direction, held as a box with no width in the other two. `round`: it was named with all the others round a
 *  side, or round two, and these are the directions that those sides face along. */
export interface Edge { along: Axis; box: Box; round?: Axis[] }
/** One thing done to make a solid. Edges that are rounded in one step are rounded together. */
export type Step = { do: "start" | "add" | "keep" | "cut"; form: Form } | { do: "round"; edges: Edge[]; by: Fraction };
/** What is made by some steps, in their order. `box` is that of the shape it starts with. */
export interface Solid {
  box: Box; steps: Step[];
  /** It is a ball, and nothing else is done to it. */
  ball: boolean;
  /** Only a full engine can make it. What is here asks for its pieces, and it has none. */
  curved: boolean;
}
export function solidOf(steps: Step[]): Solid {
  const [first] = steps as [Extract<Step, { form: Form }>];
  const ball = steps.length === 1 && first.form.kind === "ball";
  return { box: first.form.box, steps, ball, curved: !ball && steps.some((s) => s.do === "round" || s.form.kind !== "box") };
}
export const wholeBox = (box: Box): Solid => solidOf([{ do: "start", form: { kind: "box", box } }]);

export const lesser = (a: Fraction, b: Fraction): Fraction => (a.compare(b) <= 0 ? a : b);
export const greater = (a: Fraction, b: Fraction): Fraction => (a.compare(b) >= 0 ? a : b);
export const longs = (b: Box): Fraction[] => axes.map((x) => b[x][1].sub(b[x][0]));
const each = (f: (x: Axis) => [Fraction, Fraction]): Box => ({ x: f("x"), y: f("y"), z: f("z") });
const middle = (b: Box): Fraction[] => axes.map((x) => b[x][0].add(b[x][1]).mul(Fraction.half));
const radius = (s: Solid): Fraction => s.box.x[1].sub(s.box.x[0]).mul(Fraction.half);
const square = (f: Fraction): Fraction => f.mul(f);

/** The box that two boxes share, if there is one. */
export function common(a: Box, b: Box): Box | undefined {
  const shared = each((x) => [greater(a[x][0], b[x][0]), lesser(a[x][1], b[x][1])]);
  return axes.every((x) => shared[x][1].compare(shared[x][0]) > 0) ? shared : undefined;
}

/** The box round some boxes. */
export const round = (bs: Box[]): Box => each((x) => [bs.map((b) => b[x][0]).reduce(lesser), bs.map((b) => b[x][1]).reduce(greater)]);

/** What is left of a box without another, as boxes that share nothing. */
function without(b: Box, cut: Box): Box[] {
  const gone = common(b, cut);
  if (!gone) return [b];
  const left: Box[] = [];
  let rest = b;
  for (const x of axes) {
    if (rest[x][0].compare(gone[x][0]) < 0) left.push({ ...rest, [x]: [rest[x][0], gone[x][0]] });
    if (rest[x][1].compare(gone[x][1]) > 0) left.push({ ...rest, [x]: [gone[x][1], rest[x][1]] });
    rest = { ...rest, [x]: gone[x] };
  }
  return left;
}

const known = new WeakMap<Solid, Box[]>();
/** The solid as boxes that share nothing. For a ball, the box round it. */
export function pieces(s: Solid): Box[] {
  let ps = known.get(s);
  if (ps) return ps;
  if (s.curved) throw new Error("A curved solid has no boxes that it is made of.");
  ps = [s.box];
  for (const step of s.steps.slice(1)) {
    const { box } = (step as Extract<Step, { form: Form }>).form;
    if (step.do === "cut") ps = ps.flatMap((b) => without(b, box));
    else if (step.do === "keep") ps = ps.flatMap((b) => common(b, box) ?? []);
    else ps = [...ps, ...ps.reduce((more, b) => more.flatMap((m) => without(m, b)), [box])];
  }
  known.set(s, ps);
  return ps;
}

/** It goes along with its pieces, so that how deep something is in it does not depend on how it would be cut up there. */
export function placed(s: Solid, move: (b: Box) => Box): Solid {
  const to = solidOf(s.steps.map((step): Step => (step.do === "round" ? { ...step, edges: step.edges.map((e) => ({ ...e, box: move(e.box) })) } : { ...step, form: { ...step.form, box: move(step.form.box) } })));
  known.set(to, pieces(s).map(move));
  return to;
}

export function volume(s: Solid): Fraction {
  if (s.ball) return square(radius(s)).mul(radius(s)).mul(Fraction.pi).mul(new Fraction(4n, 3n));
  return pieces(s).map((b) => longs(b).reduce((a, l) => a.mul(l))).reduce((a, v) => a.add(v), Fraction.zero);
}

/** How much of it can be painted, the inside of what is cut away as well. */
export function surface(s: Solid): Fraction {
  if (s.ball) return square(longs(s.box)[0]!).mul(Fraction.pi);
  const all = pieces(s);
  const area = (b: Box, x: Axis) => axes.filter((o) => o !== x).reduce((a, o) => a.mul(b[o][1].sub(b[o][0])), Fraction.one);
  // of each two faces that look opposite ways, one is counted here
  const outside = all.flatMap((b) => axes.map((x) => area(b, x))).reduce((a, v) => a.add(v), Fraction.zero);
  // where two pieces meet there is no outside, on either
  const inside = all.flatMap((p, i) => all.slice(i + 1).flatMap((q) => axes.map((x) => {
    if (p[x][1].compare(q[x][0]) !== 0 && q[x][1].compare(p[x][0]) !== 0) return Fraction.zero;
    const shared = each((o) => [greater(p[o][0], q[o][0]), lesser(p[o][1], q[o][1])]);
    return axes.some((o) => o !== x && shared[o][1].compare(shared[o][0]) <= 0) ? Fraction.zero : area(shared, x);
  }))).reduce((a, v) => a.add(v), Fraction.zero);
  return outside.sub(inside).mul(Fraction.of(2));
}

/** How far apart two things are: the root of `square`, less `less`. Held so, since a root is seldom exact. */
export interface Distance { square: Fraction; less: Fraction }

export function distance(a: Solid, b: Solid): Distance {
  if (b.ball && !a.ball) return distance(b, a);
  if (a.ball) {
    const from = middle(a.box);
    if (b.ball) {
      const to = middle(b.box);
      return { square: from.map((f, i) => square(f.sub(to[i]!))).reduce((s, d) => s.add(d)), less: radius(a).add(radius(b)) };
    }
    const at = each((x) => [from[axes.indexOf(x)]!, from[axes.indexOf(x)]!]);
    return { square: pieces(b).map((p) => gap(at, p)).reduce(lesser), less: radius(a) };
  }
  return { square: pieces(a).flatMap((p) => pieces(b).map((q) => gap(p, q))).reduce(lesser), less: Fraction.zero };
}
/** The square of how far apart two boxes are. */
const gap = (a: Box, b: Box): Fraction =>
  axes.map((x) => square(greater(Fraction.zero, greater(b[x][0].sub(a[x][1]), a[x][0].sub(b[x][1]))))).reduce((s, d) => s.add(d));

/** Compares it with a length, exactly. */
export function compareDistance(d: Distance, length: Fraction): -1 | 0 | 1 {
  const root = length.add(d.less);
  return root.sign() < 0 ? 1 : d.square.compare(square(root));
}
/** For telling. It is nothing where they overlap. */
export const lengthOf = (d: Distance): Fraction => greater(Fraction.zero, d.square.root().sub(d.less));

export interface Meeting {
  /** What they share. For a ball, the box round it, and how deep it goes in. */
  shared: Box[];
  deep?: Fraction;
  touch: boolean;
}

/** How far a ball's middle is inside something, to its nearest side. */
function sunk(ball: Solid, other: Solid): Fraction {
  if (other.ball) return Fraction.zero;
  const at = middle(ball.box);
  return pieces(other).map((p) => axes.flatMap((x, i) => [at[i]!.sub(p[x][0]), p[x][1].sub(at[i]!)]).reduce(lesser)).reduce(greater, Fraction.zero);
}

/** Two boxes touch with a face, however small. An edge along an edge is not enough. A ball touches at a point. */
export function meeting(a: Solid, b: Solid): Meeting {
  if (a.ball || b.ball) {
    const d = distance(a, b);
    const by = d.square.compare(square(d.less));
    const box = by < 0 ? common(a.box, b.box) ?? a.box : undefined;
    return { shared: box ? [box] : [], touch: by === 0, ...(by < 0 ? { deep: d.less.sub(d.square.root()).add(a.ball ? sunk(a, b) : sunk(b, a)) } : {}) };
  }
  const shared = pieces(a).flatMap((p) => pieces(b).flatMap((q) => common(p, q) ?? []));
  return { shared, touch: !shared.length && axes.some((x) => against(a, b, x)) };
}

/** Does a face of one lie against a face of the other, square to this direction, and in this plane if one is given? */
export function against(a: Solid, b: Solid, x: Axis, at?: Fraction): boolean {
  const others = axes.filter((o) => o !== x);
  return pieces(a).some((p) => pieces(b).some((q) =>
    ([[p[x][1], q[x][0]], [p[x][0], q[x][1]]] as const).some(([f, g]) => f.compare(g) === 0 && (!at || f.compare(at) === 0)) &&
    others.every((o) => p[o][1].compare(q[o][0]) > 0 && q[o][1].compare(p[o][0]) > 0)));
}

/** Things that are linked, directly or through others, in groups. The largest comes first, and then the first named. */
export function groups<T extends object>(things: T[], linked: (a: T, b: T) => boolean): T[][] {
  const left = [...things];
  const found: T[][] = [];
  while (left.length) {
    const group = [left.shift()!];
    for (const g of group)
      for (let i = left.length - 1; i >= 0; i--) if (linked(g, left[i]!)) group.push(...left.splice(i, 1));
    found.push(things.filter((t) => group.includes(t)));
  }
  return found.sort((a, b) => b.length - a.length);
}
