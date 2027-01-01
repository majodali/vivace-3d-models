// Outlines of straight lines and arcs, on a flat plane. An arc is settled by its two ends and the way that it sets off. Its
// middle is then a fraction if they are, so all of this is exact but for two things, which say so: how big a slanting arc's radius is, and
// whether an outline crosses itself.

import { Fraction } from "./fraction.ts";

export type P = [Fraction, Fraction];
/** `left`: an arc turns to the left as it goes, which is anticlockwise. */
export interface Piece { name: string; from: P; to: P; arc?: { middle: P; left: boolean } }

const less = (a: P, b: P): P => [a[0].sub(b[0]), a[1].sub(b[1])];
const dot = (a: P, b: P): Fraction => a[0].mul(b[0]).add(a[1].mul(b[1]));
/** More than 0 if b is to the left of a. */
export const cross = (a: P, b: P): Fraction => a[0].mul(b[1]).sub(a[1].mul(b[0]));
export const back = ([x, y]: P): P => [x.neg(), y.neg()];
const leftOf = ([x, y]: P): P => [y.neg(), x];

/** The arc from one point to another that sets off in a direction. None if that leads straight there, or straight away. */
export function arcOf(from: P, to: P, off: P): Piece["arc"] | undefined {
  const [way, side] = [less(to, from), leftOf(off)];
  const over = dot(way, side);
  if (over.isZero()) return undefined;
  const k = dot(way, way).div(over.add(over)); // as far from the one end as from the other
  return { middle: [from[0].add(side[0].mul(k)), from[1].add(side[1].mul(k))], left: over.sign() > 0 };
}
/** The way that a piece goes at its start, or at its end. How long this is means nothing. */
export function heading({ from, to, arc }: Piece, at: "start" | "end"): P {
  if (!arc) return less(to, from);
  const out = leftOf(less(at === "start" ? from : to, arc.middle));
  return arc.left ? out : back(out);
}
export const sameWay = (a: P, b: P): boolean => cross(a, b).isZero() && dot(a, b).sign() > 0;

/** How far an arc goes past both its ends in a direction: one of (1, 0), (-1, 0), (0, 1) and (0, -1), from its start. None if it does not. */
export function past(p: Piece, i: 0 | 1, sign: 1 | -1): { by: Fraction; exact: boolean } | undefined {
  if (!p.arc) return undefined;
  const { middle, left } = p.arc;
  const way: P = [Fraction.zero, Fraction.zero];
  way[i] = Fraction.of(sign);
  const [a, b] = left ? [less(p.from, middle), less(p.to, middle)] : [less(p.to, middle), less(p.from, middle)]; // anticlockwise from a to b
  const [aw, wb] = [cross(a, way).sign(), cross(way, b).sign()];
  const half = cross(a, b).sign();
  if (half > 0 ? !(aw > 0 && wb > 0) : half < 0 ? !(aw > 0 || wb > 0) : aw <= 0) return undefined;
  const r = root(dot(a, a));
  return { by: middle[i].sub(p.from[i]).add(r.value.mul(Fraction.of(sign))), exact: r.exact };
}
export const radius = (p: Piece): { value: Fraction; exact: boolean } | undefined => p.arc && root(dot(less(p.from, p.arc.middle), less(p.from, p.arc.middle)));

/** Exact if it is a fraction, and otherwise right to 12 digits. */
function root(square: Fraction): { value: Fraction; exact: boolean } {
  const value = square.root();
  return { value, exact: !value.mul(value).compare(square) };
}

/** Anticlockwise, as its own pieces go. Of a run that starts and ends on an axis, closed along that. */
export function turnsLeft(run: Piece[]): boolean {
  // twice the area, by the ends, and then what each arc adds to that or takes away
  const at = run.map(seen);
  return at.reduce((sum, p) => sum + p.from[0] * p.to[1] - p.from[1] * p.to[0] + (p.arc ? p.arc.r ** 2 * (p.arc.turn - Math.sin(p.arc.turn)) : 0), 0) + closing(at) > 0;
}
const closing = (at: Seen[]): number => { const [a, b] = [at.at(-1)!.to, at[0]!.from]; return a[0] * b[1] - a[1] * b[0]; };

/** As numbers, for an engine. `turn`: how far round it goes, and less than 0 is clockwise. */
export interface Seen { from: [number, number]; to: [number, number]; arc?: { middle: [number, number]; r: number; start: number; turn: number } }
export function seen(p: Piece): Seen {
  const n = ([x, y]: P): [number, number] => [x.toNumber(), y.toNumber()];
  const [from, to] = [n(p.from), n(p.to)];
  if (!p.arc) return { from, to };
  const [a, b] = [n(less(p.from, p.arc.middle)), n(less(p.to, p.arc.middle))];
  const [start, end] = [Math.atan2(a[1], a[0]), Math.atan2(b[1], b[0])];
  const round = 2 * Math.PI;
  const by = (((p.arc.left ? end - start : start - end) % round) + round) % round;
  return { from, to, arc: { middle: n(p.arc.middle), r: Math.hypot(...a), start, turn: p.arc.left ? by : -by } };
}
/** So far along a piece, from 0 to 1. */
export function at({ from, to, arc }: Seen, t: number): [number, number] {
  if (!arc) return [from[0] + (to[0] - from[0]) * t, from[1] + (to[1] - from[1]) * t];
  const angle = arc.start + arc.turn * t;
  return [arc.middle[0] + arc.r * Math.cos(angle), arc.middle[1] + arc.r * Math.sin(angle)];
}

/** Two of its pieces that meet where neither follows on the other, if there are any. With numbers of about 15 digits. */
export function crossing(run: Piece[], closed: boolean): [Piece, Piece] | undefined {
  const all = run.map(seen);
  const size = Math.max(...all.flatMap((p) => [...(p.arc ? [p.arc.r] : []), Math.hypot(p.to[0] - p.from[0], p.to[1] - p.from[1])]));
  const near = (a: [number, number], b: [number, number], by: number) => Math.hypot(a[0] - b[0], a[1] - b[1]) < by * size;
  for (const [i, a] of all.entries()) for (const [j, b] of all.entries()) {
    if (j <= i) continue;
    const joints = [...(j === i + 1 ? [a.to] : []), ...(closed && i === 0 && j === all.length - 1 ? [a.from] : [])];
    const met = meetings(a, b, size);
    // where one goes on smoothly into the other, they are close together for a little way
    if (met === "along" || met.some((p) => !joints.some((q) => near(p, q, 1e-5)))) return [run[i]!, run[j]!];
  }
  return undefined;
}
function meetings(a: Seen, b: Seen, size: number): [number, number][] | "along" {
  const fine = 1e-9 * size;
  const minus = (p: [number, number], q: [number, number]): [number, number] => [p[0] - q[0], p[1] - q[1]];
  const on = (p: [number, number], s: Seen): boolean => {
    if (!s.arc) {
      const [d, e] = [minus(s.to, s.from), minus(p, s.from)];
      const t = Math.max(0, Math.min(1, (d[0] * e[0] + d[1] * e[1]) / (d[0] ** 2 + d[1] ** 2)));
      return Math.hypot(...minus(p, at(s, t))) < fine * 10;
    }
    const d = minus(p, s.arc.middle);
    const round = 2 * Math.PI;
    const gone = ((((Math.atan2(d[1], d[0]) - s.arc.start) * Math.sign(s.arc.turn)) % round) + round) % round;
    return Math.abs(Math.hypot(...d) - s.arc.r) < fine * 10 && (gone <= Math.abs(s.arc.turn) || [s.from, s.to].some((q) => Math.hypot(...minus(p, q)) < fine * 10));
  };
  const ends = [a.from, a.to].filter((p) => on(p, b)).concat([b.from, b.to].filter((p) => on(p, a)));
  const [lined, other] = a.arc ? [b, a] : [a, b];
  if (!lined.arc) {
    const d = minus(lined.to, lined.from);
    const long = Math.hypot(...d);
    const u: [number, number] = [d[0] / long, d[1] / long];
    if (!other.arc) {
      const e = minus(other.to, other.from);
      const over = u[0] * e[1] - u[1] * e[0];
      const f = minus(other.from, lined.from);
      if (Math.abs(over) < 1e-12 * Math.hypot(...e)) { // side by side, or in one line
        if (Math.abs(u[0] * f[1] - u[1] * f[0]) > fine) return [];
        const [p, q] = [f, minus(other.to, lined.from)].map((x) => x[0] * u[0] + x[1] * u[1]) as [number, number];
        return Math.min(long, Math.max(p, q)) - Math.max(0, Math.min(p, q)) > fine * 10 ? "along" : ends;
      }
      const t = (f[0] * e[1] - f[1] * e[0]) / over;
      const p: [number, number] = [lined.from[0] + u[0] * t, lined.from[1] + u[1] * t];
      return on(p, lined) && on(p, other) ? [p] : ends;
    }
    const f = minus(other.arc.middle, lined.from);
    const t = f[0] * u[0] + f[1] * u[1];
    const off = Math.abs(f[0] * u[1] - f[1] * u[0]);
    if (off > other.arc.r + fine) return ends;
    const half = Math.sqrt(Math.max(0, other.arc.r ** 2 - off ** 2));
    return ends.concat([t - half, t + half].map((s): [number, number] => [lined.from[0] + u[0] * s, lined.from[1] + u[1] * s]).filter((p) => on(p, lined) && on(p, other)));
  }
  const [p, q] = [a.arc!, b.arc!];
  const d = minus(q.middle, p.middle);
  const apart = Math.hypot(...d);
  if (apart < fine) {
    if (Math.abs(p.r - q.r) > fine) return [];
    // on one circle: one goes over the other if its middle is there, or if an end of one is within the other and not at its end
    const within = (e: [number, number], s: Seen) => [s.from, s.to].every((x) => Math.hypot(...minus(x, e)) > fine * 10);
    return on(at(a, 0.5), b) || on(at(b, 0.5), a) || ends.some((e) => within(e, a) || within(e, b)) ? "along" : ends;
  }
  if (apart > p.r + q.r + fine || apart < Math.abs(p.r - q.r) - fine) return ends;
  const along = (p.r ** 2 - q.r ** 2 + apart ** 2) / (2 * apart);
  const half = Math.sqrt(Math.max(0, p.r ** 2 - along ** 2));
  const u: [number, number] = [d[0] / apart, d[1] / apart];
  return ends.concat([half, -half].map((s): [number, number] => [p.middle[0] + u[0] * along - u[1] * s, p.middle[1] + u[1] * along + u[0] * s]).filter((e) => on(e, a) && on(e, b)));
}
