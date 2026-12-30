// The tool's own engine: boxes, boxes with boxes cut from them, and balls, turned any way.
// Exact as long as everything faces the directions of the space. Otherwise it computes
// with numbers of about 15 digits.

import { settled } from "../motion.ts";
import { axes, type Box, compareDistance, distance, lengthOf, meeting, pieces, type Solid } from "../solids.ts";
import { Fraction } from "../fraction.ts";
import type { At, Engine } from "./engine.ts";

export type V = [number, number, number];
/** A turned box: its middle, its three directions, and half of how long it is in each. */
export interface Turned { at: V; way: V[]; half: V }

export const dot = (a: V, b: V): number => a[0] * b[0] + a[1] * b[1] + a[2] * b[2];
export const minus = (a: V, b: V): V => [a[0] - b[0], a[1] - b[1], a[2] - b[2]];
export const plus = (a: V, b: V, by = 1): V => [a[0] + b[0] * by, a[1] + b[1] * by, a[2] + b[2] * by];
export const cross = (a: V, b: V): V => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]];
const clamp = (x: number, to: number): number => Math.max(-to, Math.min(to, x));

export const own: Engine = {
  name: "the tool's own",
  error: () => 0,
  into(a, b) {
    const still = facing(a, b);
    if (still) {
      const { shared, deep } = meeting(...still);
      return shared.length ? (deep?.toNumber() ?? Math.max(...pieces(still[0]).flatMap((p) => pieces(still[1]).map((q) => wayOut(p, q))))) : 0;
    }
    const small = 1e-9 * Math.max(...[a, b].flatMap((x) => axes.flatMap((k) => x.solid.box[k].map((f) => Math.abs(f.toNumber())))));
    const deep = a.solid.ball || b.solid.ball ? ballInto(a, b) : Math.max(0, ...pairs(a, b).map(([p, q]) => boxInto(p, q)));
    return deep > small ? deep : 0;
  },
  between(a, b) {
    const still = facing(a, b);
    if (still) return compareDistance(distance(...still), Fraction.zero) <= 0 ? 0 : lengthOf(distance(...still)).toNumber();
    if (a.solid.ball || b.solid.ball) {
      const [ball, other] = a.solid.ball ? [a, b] : [b, a];
      const { at, r } = ballOf(ball);
      return Math.max(0, Math.min(...turned(other).map((q) => fromBox(at, q))) - r);
    }
    return Math.min(...pairs(a, b).map(([p, q]) => (boxInto(p, q) > 0 ? 0 : boxesApart(p, q))));
  },
};

/** How far one box has to go to be out of the other, the shortest way. That can be more than the space they share is thick. */
const wayOut = (p: Box, q: Box): number => Math.min(...axes.flatMap((x) => [p[x][1].sub(q[x][0]).toNumber(), q[x][1].sub(p[x][0]).toNumber()]));
/** The two of them where exact geometry can tell: turned alike, or by quarter turns only. */
function facing(a: At, b: At): [Solid, Solid] | undefined {
  if (a.turn === b.turn) return [a.solid, b.solid];
  const [p, q] = [settled(a.solid, a.turn), settled(b.solid, b.turn)];
  return p && q ? [p, q] : undefined;
}

/** A box in numbers, facing as it was made. */
export function still(b: Box): Turned {
  const [from, to] = [0, 1].map((k) => axes.map((x) => b[x][k as 0 | 1].toNumber())) as [V, V];
  return { at: plus(from, to).map((x) => x / 2) as V, half: minus(to, from).map((x) => x / 2) as V, way: [[1, 0, 0], [0, 1, 0], [0, 0, 1]] };
}
const known = new WeakMap<Solid, Turned[]>(); // the pieces before they are turned
function turned({ solid, turn }: At): Turned[] {
  let ps = known.get(solid);
  if (!ps) known.set(solid, (ps = pieces(solid).map(still)));
  if (!turn) return ps;
  const m = turn.m.map((row) => row.map((x) => x.toNumber())) as [V, V, V];
  const t = turn.t.map((x) => x.toNumber()) as V;
  const way = [0, 1, 2].map((i): V => [m[0]![i]!, m[1]![i]!, m[2]![i]!]);
  return ps.map((p) => ({ at: plus([dot(m[0], p.at), dot(m[1], p.at), dot(m[2], p.at)], t), half: p.half, way }));
}
const pairs = (a: At, b: At): [Turned, Turned][] => {
  const others = turned(b);
  return turned(a).flatMap((p) => others.map((q): [Turned, Turned] => [p, q]));
};

/** How far two boxes go into each other, the way it is least. */
const boxInto = (a: Turned, b: Turned): number => Math.max(0, least(a, b, true).over);
/** The direction in which two boxes go least into each other, and how far that is. They are apart if some direction
 *  shows them apart, and one of these 15 does if any does. Then it is less than 0. `soon`: any that does will do. */
export function least(a: Turned, b: Turned, soon = false): { over: number; way: V } {
  const between = minus(b.at, a.at);
  let found = { over: Infinity, way: [0, 0, 0] as V };
  for (const way of [...a.way, ...b.way, ...a.way.flatMap((p) => b.way.map((q) => cross(p, q)))]) {
    const long = Math.hypot(...way);
    if (long < 1e-9) continue; // two edges that lie the same way show nothing new
    const reach = (t: Turned) => t.way.reduce((s, w, i) => s + Math.abs(dot(w, way)) * t.half[i]!, 0);
    const along = dot(between, way);
    const over = (reach(a) + reach(b) - Math.abs(along)) / long;
    if (over < found.over) found = { over, way: way.map((x) => (along < 0 ? -x : x) / long) as V };
    if (soon && over <= 0) break;
  }
  return found;
}

/** The nearest point of a box. */
export function nearest(p: V, b: Turned): V {
  const from = minus(p, b.at);
  return b.way.reduce((at, w, i) => plus(at, w, clamp(dot(from, w), b.half[i]!)), b.at);
}
/** From a point to a box. Less than nothing inside it: how far it is to the nearest side. */
function fromBox(p: V, b: Turned): number {
  const from = minus(p, b.at);
  const over = b.way.map((w, i) => Math.abs(dot(from, w)) - b.half[i]!);
  const most = Math.max(...over);
  return most <= 0 ? most : Math.hypot(...over.map((x) => Math.max(0, x)));
}
function ballOf({ solid, turn }: At): { at: V; r: number } {
  const b = settled(solid, turn)!.box;
  return { at: axes.map((x) => b[x][0].add(b[x][1]).toNumber() / 2) as V, r: b.x[1].sub(b.x[0]).toNumber() / 2 };
}
function ballInto(a: At, b: At): number {
  const [ball, other] = a.solid.ball ? [a, b] : [b, a];
  const { at, r } = ballOf(ball);
  return Math.max(0, r - Math.min(...turned(other).map((q) => fromBox(at, q)))); // two balls are always told exactly
}

const ends = [-1, 1];
export const corners = (t: Turned): V[] => ends.flatMap((x) => ends.flatMap((y) => ends.map((z) => plus(plus(plus(t.at, t.way[0]!, x * t.half[0]), t.way[1]!, y * t.half[1]), t.way[2]!, z * t.half[2]))));
const boxesApart = (a: Turned, b: Turned): number => Math.hypot(...minus(...closest(a, b)));
/** The points of two boxes that are apart where they are closest: a corner of one and the other, or two edges. */
export function closest(a: Turned, b: Turned): [V, V] {
  const edges = (t: Turned): [V, V, number][] => [0, 1, 2].flatMap((i) => ends.flatMap((x) => ends.map((y): [V, V, number] => {
    const [j, k] = [(i + 1) % 3, (i + 2) % 3] as [0, 1];
    return [plus(plus(t.at, t.way[j]!, x * t.half[j]), t.way[k]!, y * t.half[k]), t.way[i]!, t.half[i]!];
  })));
  const others = edges(b);
  let found: [V, V] = [a.at, b.at];
  let least = Infinity;
  const tried = (p: V, q: V) => { const d = Math.hypot(...minus(p, q)); if (d < least) [least, found] = [d, [p, q]]; };
  for (const p of corners(a)) tried(p, nearest(p, b));
  for (const q of corners(b)) tried(nearest(q, a), q);
  for (const [p, u, pu] of edges(a))
    for (const [q, v, qv] of others) {
      const [w, uv] = [minus(p, q), dot(u, v)];
      const flat = 1 - uv * uv;
      let s = flat < 1e-12 ? 0 : clamp((uv * dot(v, w) - dot(u, w)) / flat, pu);
      const t = clamp(dot(v, w) + s * uv, qv);
      s = clamp(t * uv - dot(u, w), pu);
      tried(plus(p, u, s), plus(q, v, t));
    }
  return found;
}
