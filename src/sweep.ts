// The worst that hinges can do, over all their angles together and not at steps.
//
// All the angles are taken at once, as one stretch. From how things are in the middle of it,
// and how far each corner can be carried by the ends of it, follows a bound: nothing
// in the whole stretch is worse than that. If the bound is no worse than what has been found, the
// stretch is done with. If it is, it is halved. So what is left out is known to be no worse, to
// within `fine`. That is needed because a door touches its cabinet at every angle.

import { closest, corners, cross, dot, least, minus, nearest, plus, still, type Turned, type V } from "./engines/own.ts";
import type { Link, Motion } from "./motion.ts";
import { longs, pieces, type Solid } from "./solids.ts";
import type { Worked } from "./work.ts";

export interface Worst {
  /** How deep, how near (as a number less than 0), how far, or how big. */
  value: number;
  /** Where that is, in degrees, in as few digits as will do. */
  at: Record<string, number>;
  looks: number;
  /** If it was given up: nothing is worse than this, and whether anything is as bad is not known. */
  most?: number;
}
export type Goal = "deepest" | "nearest" | "farthest";
/** One of the three ways the whole can be long, to be as big or, with -1, as small as it gets. */
export type Long = [axis: 0 | 1 | 2, sign: 1 | -1];
export interface Sweep {
  /** In mm. An overlap no deeper than this can be missed. */
  fine: number;
  /** In mm. A distance or a size may be worse by so much somewhere else. */
  close: number;
  pair(goal: Goal, a: string, b: string, hinges: string[]): Worst | undefined;
  overall(longs: Long[], hinges: string[]): Worst;
}

/** After this much work on one question it is given up: so many pairs of boxes looked at. Whether two parts overlap has to be
 *  settled, so it gets more. How deep, how far and how big are by then known nearly enough. */
const enough = { settle: 100_000, measure: 15_000 };
const degree = Math.PI / 180;

/** Where some hinges take a thing, and for each of them the line it turns about as it is then. */
interface Frame { m: [V, V, V]; t: V; way: V[]; on: V[]; half: number[] }
/** A point so taken, how fast each hinge carries it, and the most that can be anywhere in the stretch. */
interface Point { p: V; goes: V[]; most: number[]; far: number }
/** A box, or a ball as a point with a size round it. */
interface Piece extends Turned { r: number; tips: V[] }

const by = (m: [V, V, V], v: V): V => [dot(m[0], v), dot(m[1], v), dot(m[2], v)];
const long = (v: V): number => Math.sqrt(dot(v, v));
const less = (v: V): V => [-v[0], -v[1], -v[2]];

function frame(links: Link[], angles: number[], half: number[]): Frame {
  let [m, t]: [[V, V, V], V] = [[[1, 0, 0], [0, 1, 0], [0, 0, 1]], [0, 0, 0]];
  const [way, on]: [V[], V[]] = [[], []];
  for (const [n, { k, o, sign }] of links.entries()) {
    way.push([m[0][k] * sign, m[1][k] * sign, m[2][k] * sign]);
    const at = plus(by(m, o), t);
    on.push(at);
    const [i, j] = [(k + 1) % 3, (k + 2) % 3] as [0, 1];
    const [c, s] = [Math.cos(angles[n]!), Math.sin(angles[n]!) * sign];
    m = m.map((row): V => { const r: V = [...row]; r[i] = row[i] * c + row[j] * s; r[j] = row[j] * c - row[i] * s; return r; }) as [V, V, V];
    t = minus(at, by(m, o));
  }
  return { m, t, way, on, half };
}

function point(f: Frame, v: V): Point {
  const p = plus(by(f.m, v), f.t);
  const goes = f.way.map((w, n) => cross(w, minus(p, f.on[n]!)));
  const most = goes.map(long);
  let far = 0; // a hinge is reached only by those beyond it
  for (let n = most.length - 1; n >= 0; n--) { most[n]! += far; far += f.half[n]! * most[n]!; }
  return { p, goes, most, far };
}

/** How to find the furthest that a point gets in a direction, anywhere in the stretch. */
function furthest(f: Frame, u: V): (x: Point) => number {
  const many = f.way.length;
  if (!many) return ({ p }) => dot(u, p);
  if (many === 1) { // it goes round in a circle, so this is exact
    const [w, o, h] = [f.way[0]!, f.on[0]!, f.half[0]!];
    const [still, along, cos, sin] = [dot(u, o), dot(u, w), Math.cos(h), Math.sin(h)];
    return ({ p, goes }) => {
      const middle = still + dot(w, minus(p, o)) * along;
      const [x, y] = [dot(u, p) - middle, dot(u, goes[0]!)];
      return middle + (Math.abs(Math.atan2(y, x)) <= h ? Math.sqrt(x * x + y * y) : x * cos + Math.abs(y) * sin);
    };
  }
  // as fast as it sets off, and then what the bends can add, which is not much in a short stretch
  const bends = f.way.map((w, i) => {
    let across = long(cross(u, w));
    for (let j = 0; j < i; j++) if (long(cross(f.way[j]!, w)) > 1e-12) across += f.half[j]!;
    return Math.min(1, across) * f.half[i]!;
  });
  return ({ p, goes, most, far }) => {
    let [more, beyond] = [0, 0];
    for (let i = many - 1; i >= 0; i--) {
      const goesBy = f.half[i]! * most[i]!;
      more += Math.abs(dot(u, goes[i]!)) * f.half[i]! + bends[i]! * (goesBy / 2 + beyond);
      beyond += goesBy;
    }
    return dot(u, p) + Math.min(more, far);
  };
}
function furthestOf(f: Frame, u: V, ps: Point[]): number {
  const of = furthest(f, u);
  let most = -Infinity;
  for (const p of ps) { const x = of(p); if (x > most) most = x; }
  return most;
}
/** How far a piece reaches in a direction. */
const reach = (x: Piece, u: V): number => dot(u, x.at) + x.way.reduce((t, w, i) => t + Math.abs(dot(u, w)) * x.half[i]!, 0) + x.r;

export function sweepOf(w: Worked, motion: Motion): Sweep {
  const fine = 1e-6 * Math.max(...longs(w.overall).map((l) => l.toNumber()));
  const close = 10 * fine;
  const known = new Map(w.parts.map((p) => [p.part.name, made(p.solid)]));
  const range = (called: string): [number, number] => {
    const h = motion.hinges.find((x) => x.called === called)!;
    return [h.from.toNumber() * degree, h.to.toNumber() * degree];
  };

  return {
    fine, close,
    pair(goal, a, b, hinges) {
      const links = motion.links(b, a).filter((l) => hinges.includes(l.called));
      if (!links.length) return undefined;
      const back = links.toReversed().map((l): Link => ({ ...l, sign: l.sign === 1 ? -1 : 1 }));
      const [as, bs] = [known.get(a)!, known.get(b)!];
      const names = links.map((l) => l.called);

      const look = (angles: number[], half: number[], live: [Piece, Piece][], done: number) => {
        const there = frame(links, angles, half); // b, as a sees it
        const here = frame(back, angles.toReversed(), half.toReversed()); // and a, as b does
        const points = new Map<Piece, Point[]>();
        const tips = (x: Piece, f: Frame) => { let ps = points.get(x); if (!ps) points.set(x, (ps = x.tips.map((v) => point(f, v)))); return ps; };
        let value = goal === "farthest" ? Infinity : -Infinity;
        let most = value;
        const reaches = names.map(() => 0);
        const left: typeof live = [];
        for (const pair of live) {
          const [x, y] = pair;
          const ys = tips(y, there);
          for (const p of ys) p.most.forEach((r, n) => (reaches[n] = Math.max(reaches[n]!, r)));
          const turned: Piece = { ...y, at: plus(by(there.m, y.at), there.t), way: y.way.map((v) => by(there.m, v)) };
          const { over, way, q } = facing(x, turned, goal !== "deepest");
          if (goal === "farthest") {
            const apart = Math.max(0, -over);
            value = Math.min(value, apart);
            const far = Math.max(...ys.map((p) => p.far));
            let bound = apart + far;
            if (apart > 0 && q) { // the point of b that is nearest now is followed, and the nearest then is no further
              const p = point(there, by(turnedBack(there.m), minus(q, there.t)));
              bound = Math.min(bound, apart + p.far, Math.hypot(Math.max(0, apart + furthest(there, way)(p) - dot(way, p.p)), p.far));
            }
            // where they touch at a hinge they go on touching, as that point hardly moves
            if (!apart) for (const o of there.on) {
              let to = o;
              for (let i = 0; i < 8; i++) to = nearest(nearest(to, x), turned);
              bound = Math.min(bound, long(minus(nearest(to, x), to)) + point(there, by(turnedBack(there.m), minus(to, there.t))).far);
            }
            most = Math.min(most, bound);
            left.push(pair);
            continue;
          }
          const now = goal === "nearest" ? Math.min(0, over) : over;
          value = Math.max(value, now);
          // apart in any one direction is apart, so the best of a few directions will do
          let bound = reach(x, way) + furthestOf(there, less(way), ys) + y.r;
          for (const s of x.r ? [] : [1, -1]) for (const v of x.way) {
            if (bound <= done) break;
            const u = s < 0 ? less(v) : v;
            bound = Math.min(bound, reach(x, u) + furthestOf(there, less(u), ys) + y.r);
          }
          for (const s of y.r ? [] : [1, -1]) for (const v of y.way) {
            if (bound <= done) break;
            const u = s < 0 ? less(v) : v;
            bound = Math.min(bound, reach(y, u) + furthestOf(here, less(u), tips(x, here)) + x.r);
          }
          if (goal === "nearest") bound = Math.min(0, bound);
          most = Math.max(most, bound);
          if (bound > done) left.push(pair);
        }
        return { value, most, live: left, reaches, work: live.length };
      };
      const all = as.flatMap((x) => bs.map((y): [Piece, Piece] => [x, y]));
      return worst(names, names.map(range), look, all, goal === "deepest" ? fine : -Infinity, close, fine);
    },

    overall(of, hinges) {
      const each = w.parts.map((p) => ({ links: motion.links(p.part.name).filter((l) => hinges.includes(l.called)), pieces: known.get(p.part.name)! }));
      const look = (angles: number[], half: number[]) => {
        const reaches = hinges.map(() => 0);
        let work = 0;
        const all = each.map(({ links, pieces }) => {
          const n = links.map((l) => hinges.indexOf(l.called));
          const f = frame(links, n.map((i) => angles[i]!), n.map((i) => half[i]!));
          const points = pieces.flatMap((x) => x.tips.map((v) => ({ ...point(f, v), r: x.r })));
          for (const p of points) p.most.forEach((r, i) => (reaches[n[i]!] = Math.max(reaches[n[i]!]!, r)));
          work += points.length / 10;
          return { f, points };
        });
        let [value, most] = [0, 0];
        for (const [axis, sign] of of)
          for (const end of [1, -1]) {
            const u: V = [0, 0, 0];
            u[axis] = end;
            let [now, bound] = [-Infinity, -Infinity];
            for (const { f, points } of all) {
              const get = furthest(f, sign > 0 ? u : less(u));
              for (const p of points) {
                const at = dot(u, p.p);
                now = Math.max(now, at + p.r);
                // as big as it gets, or, of the smallest, the furthest back that any point gets
                bound = Math.max(bound, sign > 0 ? get(p) + p.r : p.r - get(p));
              }
            }
            value += sign * now;
            most += sign * bound;
          }
        return { value, most, live: [], reaches, work };
      };
      return worst(hinges, hinges.map(range), look, [], -Infinity, close, fine);
    },
  };
}

function made(s: Solid): Piece[] {
  if (s.ball) { const b = still(s.box); return [{ at: b.at, way: b.way, half: [0, 0, 0], r: b.half[0], tips: [b.at] }]; }
  return pieces(s).map((p) => { const b = still(p); return { ...b, r: 0, tips: corners(b) }; });
}
const turnedBack = (m: [V, V, V]): [V, V, V] => [0, 1, 2].map((i): V => [m[0][i as 0], m[1][i as 0], m[2][i as 0]]) as [V, V, V];

/** How far two pieces go into each other, or, less than 0, how far they are apart. And which way it is from one to the other. */
function facing(x: Piece, y: Piece, exactly: boolean): { over: number; way: V; q?: V } {
  const found = x.r || y.r ? besideBall(x, y) : least(x, y);
  if (!exactly || found.over > 0 || x.r || y.r) return found;
  const [p, q] = closest(x, y);
  const [way, apart] = [minus(q, p), long(minus(q, p))];
  return apart > 1e-9 * (long(x.half) + long(y.half)) ? { over: -apart, way: way.map((v) => v / apart) as V, q } : { over: 0, way: found.way, q };
}
/** The same, where one or both are balls. */
function besideBall(x: Piece, y: Piece): { over: number; way: V; q?: V } {
  if (!x.r) { const { over, way } = besideBall(y, x); const back = less(way); return { over, way: back, q: y.at }; }
  const p = y.r ? y.at : nearest(x.at, y);
  const [to, apart] = [minus(p, x.at), long(minus(p, x.at))];
  if (apart > 1e-9 * x.r) return { over: x.r + y.r - apart, way: to.map((v) => v / apart) as V, q: p };
  // the middle of the ball is inside the box: out by the nearest side
  const from = minus(x.at, y.at);
  const sides = y.way.map((w, i): [number, V] => { const d = dot(from, w); return [y.half[i]! - Math.abs(d), d < 0 ? w : less(w)]; });
  const [out, way] = sides.reduce((a, b) => (b[0] < a[0] ? b : a));
  return { over: x.r + Math.max(0, out), way };
}

type Seen<T> = { value: number; most: number; live: T[]; reaches: number[]; work: number };
/** Halves until nothing left can be worse than what was found by more than `close`. What is no worse than `start` is not found. */
function worst<T>(names: string[], ranges: [number, number][], look: (angles: number[], half: number[], live: T[], done: number) => Seen<T>, all: T[], start: number, close: number, fine: number): Worst {
  let [best, at, looks, work] = [start, ranges.map(() => 0), 0, 0];
  let found = false;
  const none = ranges.map(() => 0);
  const see = (angles: number[], half: number[], live: T[], done: number): Seen<T> => { const s = look(angles, half, live, done); looks++; work += s.work; return s; };
  const value = (q: number[]): number => see(q, none, all, Infinity).value;
  const done = (): number => best + (found ? close : 0);
  const spent = (): boolean => work > (found ? enough.measure : enough.settle);
  const take = (q: number[], v: number): boolean => v > best && ((best = v), (at = q), (found = true));
  const clamp = (x: number, n: number): number => Math.min(ranges[n]![1], Math.max(ranges[n]![0], x));
  /** From the worst so far to the worst round about. */
  const climb = (step: number): void => {
    const until = looks + 1000;
    for (; step > 1e-10 && looks < until; step /= 2)
      for (let better = true; better && looks < until; ) {
        better = false;
        for (let n = 0; n < at.length; n++)
          for (const s of [step, -step]) {
            const q = at.with(n, clamp(at[n]! + s, n));
            if (q[n] !== at[n] && take(q, value(q))) better = true;
          }
      }
  };

  // the ends first, where the worst often is
  if (names.length < 5) {
    const ends = ranges.reduce<number[][]>((qs, r) => qs.flatMap((q) => [...new Set([r[0], 0, r[1]])].map((x) => [...q, x])), [[]]);
    for (const q of ends) take(q, value(q));
    if (found) climb(0.1);
  }
  let left: { angles: number[]; half: number[]; live: T[]; most: number }[] = [{ angles: ranges.map(([a, b]) => (a + b) / 2), half: ranges.map(([a, b]) => (b - a) / 2), live: all, most: Infinity }];
  while (left.length && !spent()) {
    const next: typeof left = [];
    const before = best;
    let wide = 0;
    let from = 0; // how far through what is left
    for (; from < left.length && !spent(); from++) {
      const c = left[from]!;
      if (c.most <= done()) continue;
      const s = see(c.angles, c.half, c.live, done());
      if (take(c.angles, s.value)) wide = Math.max(...c.half);
      const most = Math.min(c.most, s.most);
      if (most <= done()) continue;
      const n = s.reaches.reduce((a, r, i) => (r * c.half[i]! > s.reaches[a]! * c.half[a]! ? i : a), 0);
      const half = c.half.with(n, c.half[n]! / 2);
      for (const side of [-1, 1]) next.push({ angles: c.angles.with(n, c.angles[n]! + side * half[n]!), half, live: s.live, most });
    }
    if (best > before + close / 4) climb(wide);
    left = [...left.slice(from), ...next].filter((c) => c.most > done());
  }
  const most = left.reduce((t, c) => Math.max(t, c.most), -Infinity);

  // in as few digits as will do: at 0° if that is as bad, or at a whole degree, or a tenth
  const near = (q: number[]) => { const v = value(q); if (v < best - fine) return false; best = Math.max(best, v); return true; };
  if (found) {
    for (let n = 0; n < at.length; n++) if (near(at.with(n, clamp(0, n)))) at = at.with(n, clamp(0, n));
    for (let digits = 0; digits < 8; digits++) {
      const q = at.map((x, n) => clamp(+(x / degree).toFixed(digits) * degree, n));
      if (near(q)) { at = q; break; }
    }
  }
  return { value: found ? best : 0, at: Object.fromEntries(names.map((n, i) => [n, +(at[i]! / degree).toFixed(8)])), looks, ...(left.length ? { most } : {}) };
}
