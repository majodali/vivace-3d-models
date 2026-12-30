// Where hinges take the parts that go with them. A quarter turn is exact. At any other
// angle the sine and the cosine are taken to 15 places, and the rest is exact.

import type { Model } from "./build.ts";
import { Fraction } from "./fraction.ts";
import type { Problem } from "./outline.ts";
import { axisOf } from "./sentence.ts";
import { axes, type Box, pieces, placed, round, type Solid, solidOf } from "./solids.ts";
import { endOf, type Worked } from "./work.ts";

/** Each point p goes to m p + t. */
export interface Turn { m: Fraction[][]; t: Fraction[] }
export interface Hinged { called: string; part: string; from: Fraction; to: Fraction; at: number }
/** A hinge in numbers: it turns by the right hand about direction k through o, or against it. */
export interface Link { called: string; k: 0 | 1 | 2; o: [number, number, number]; sign: 1 | -1 }
/** How far each hinge has turned, in degrees. One that is not named is at 0. */
export type Angles = Record<string, Fraction>;
export interface Motion {
  hinges: Hinged[];
  problems: Problem[];
  /** The hinges that move one part as seen from another, those nearest the other first. Without the other, as seen from what stays. */
  links(part: string, from?: string): Link[];
  /** Where a part has gone to. Two parts that go together are given the same turn, and one that stays is given none. */
  turns(angles: Angles): (part: string) => Turn | undefined;
}

export function motionOf(m: Model, w: Worked): Motion {
  const { zero, one, half } = Fraction;
  const problems: Problem[] = [];
  const box = (n: string): Box => (w.parts.find((p) => p.part.name === n) ?? w.parts.flatMap((p) => p.shapes).find((s) => s.shape.name === n)!).box;
  /** For each hinge: the direction it turns about, a point on it, and which way the angle grows. */
  const about = new Map<string, { k: number; o: Fraction[]; sign: Fraction }>();
  for (const p of m.parts) {
    const h = p.joint?.hinge;
    if (!h) continue;
    const o = [zero, zero, zero];
    for (const side of h.edge) o[axes.indexOf(axisOf[side])] = box(h.of)[axisOf[side]][endOf(side, m.left)];
    const k = axes.findIndex((x) => h.edge.every((side) => axisOf[side] !== x));
    const own = box(p.name);
    const from = axes.map((x, i) => (x === axisOf[h.place] ? own[x][endOf(h.place, m.left)] : own[x][0].add(own[x][1]).mul(half)).sub(o[i]!));
    // turning by the right hand about direction k, a point moves along k x (p - o)
    const [i, j] = [(k + 1) % 3, (k + 2) % 3];
    const goes = [zero, zero, zero];
    goes[i] = from[j]!.neg();
    goes[j] = from[i]!;
    const way = axes.indexOf(axisOf[h.moving]);
    const by = endOf(h.moving, m.left) === 1 ? goes[way]! : goes[way]!.neg();
    if (by.isZero()) problems.push({ text: `${p.name}'s ${h.place} does not start to move ${h.way} when it turns about ${h.of}'s ${h.edge.join(" ")} edge.`, at: [p.joint!.at] });
    about.set(p.name, { k, o, sign: by.sign() < 0 ? one.neg() : one });
  }
  return {
    problems,
    hinges: m.parts.flatMap((p) => (p.joint?.hinge ? [{ called: p.joint.hinge.called, part: p.name, from: p.joint.hinge.from, to: p.joint.hinge.to, at: p.joint.at }] : [])),
    links(part, from) {
      // from a part to what stays, nearest first
      const down = (n: string): string[] => { const to = m.parts.find((p) => p.name === n)!.joint?.to; return to ? [n, ...down(to)] : [n]; };
      const [a, b] = [from ? down(from) : [], down(part)];
      const link = (n: string, against: boolean): Link[] => {
        const h = about.get(n);
        if (!h) return [];
        const sign = (h.sign.sign() < 0) !== against ? -1 : 1;
        return [{ called: m.parts.find((p) => p.name === n)!.joint!.hinge!.called, k: h.k as Link["k"], o: h.o.map((x) => x.toNumber()) as Link["o"], sign }];
      };
      // what both stand on moves both, and is not seen
      return [...a.filter((n) => !b.includes(n)).flatMap((n) => link(n, true)), ...b.filter((n) => !a.includes(n)).toReversed().flatMap((n) => link(n, false))];
    },
    turns(angles) {
      const known = new Map<string, Turn | undefined>();
      const turn = (n: string): Turn | undefined => {
        if (known.has(n)) return known.get(n);
        const { joint } = m.parts.find((p) => p.name === n)!;
        const under = joint && turn(joint.to);
        const angle = joint?.hinge && angles[joint.hinge.called];
        const own = angle && !angle.isZero() ? turned(about.get(n)!, angle) : undefined;
        const t = own && under ? after(under, own) : (own ?? under);
        known.set(n, t);
        return t;
      };
      return turn;
    },
  };
}

function turned({ k, o, sign }: { k: number; o: Fraction[]; sign: Fraction }, angle: Fraction): Turn {
  const [c, s] = [cosine(angle), cosine(angle.sub(Fraction.of(90))).mul(sign)];
  const [i, j] = [(k + 1) % 3, (k + 2) % 3];
  const m = axes.map((_, r) => axes.map((_, q) => (r === q ? Fraction.one : Fraction.zero)));
  m[i]![i] = c; m[j]![j] = c; m[j]![i] = s; m[i]![j] = s.neg();
  const back = times(m, o);
  return { m, t: o.map((x, r) => x.sub(back[r]!)) };
}
const times = (m: Fraction[][], v: Fraction[]): Fraction[] => m.map((row) => row.reduce((t, x, i) => (x.isZero() ? t : t.add(x.mul(v[i]!))), Fraction.zero));
/** One turn, and then another. */
const after = (then: Turn, first: Turn): Turn => ({
  m: then.m.map((row) => axes.map((_, q) => row.reduce((t, x, i) => t.add(x.mul(first.m[i]![q]!)), Fraction.zero))),
  t: times(then.m, first.t).map((x, i) => x.add(then.t[i]!)),
});

function cosine(angle: Fraction): Fraction {
  const quarters = angle.div(Fraction.of(90));
  if (quarters.isWhole()) return Fraction.of([1, 0, -1, 0][Number(((quarters.n % 4n) + 4n) % 4n)]!);
  return new Fraction(BigInt(Math.round(Math.cos((angle.toNumber() * Math.PI) / 180) * 1e15)), 10n ** 15n);
}

const quarter = (t: Turn): boolean => t.m.every((row) => row.every((x) => x.isWhole()));
/** The box round a turned one. After quarter turns it is that box. */
function moved(b: Box, t: Turn): Box {
  const ends = t.m.map((row, r) => row.reduce(([lo, hi], x, i): [Fraction, Fraction] => {
    const [p, q] = [x.mul(b[axes[i]!][0]), x.mul(b[axes[i]!][1])];
    return p.compare(q) < 0 ? [lo.add(p), hi.add(q)] : [lo.add(q), hi.add(p)];
  }, [t.t[r]!, t.t[r]!] as [Fraction, Fraction]));
  return { x: ends[0]!, y: ends[1]!, z: ends[2]! };
}
const ballAt = (b: Box, t: Turn): Box => {
  const r = b.x[1].sub(b.x[0]).mul(Fraction.half);
  const at = times(t.m, axes.map((x) => b[x][0].add(r))).map((x, i) => x.add(t.t[i]!));
  return { x: [at[0]!.sub(r), at[0]!.add(r)], y: [at[1]!.sub(r), at[1]!.add(r)], z: [at[2]!.sub(r), at[2]!.add(r)] };
};
/** The solid after its turn, if it still faces the directions of the space. A ball always does. */
export function settled(s: Solid, t: Turn | undefined): Solid | undefined {
  if (!t) return s;
  if (s.ball) return solidOf([{ do: "start", form: { kind: "ball", box: ballAt(s.box, t) } }]);
  return quarter(t) ? placed(s, (b) => moved(b, t)) : undefined;
}
/** The box round some solids, each turned. */
export function roundTurned(all: { solid: Solid; turn: Turn | undefined }[]): Box {
  return round(all.flatMap(({ solid, turn }) => (!turn ? pieces(solid) : solid.ball ? [ballAt(solid.box, turn)] : pieces(solid).map((p) => moved(p, turn)))));
}
